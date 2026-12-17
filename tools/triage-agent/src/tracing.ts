/**
 * Tracing to a local Phoenix (npm run phoenix, then http://localhost:6006).
 *
 *   import { query, flushTraces } from './tracing.js';
 *
 * Use this query() instead of the one from @anthropic-ai/claude-agent-sdk: each call becomes a trace,
 * with one span per tool call and one LLM span per model, which carries the tokens and the cost.
 * Call flushTraces() before your program exits.
 */
import * as ClaudeAgentSDK from '@anthropic-ai/claude-agent-sdk';
import { ClaudeAgentSDKInstrumentation } from '@arizeai/openinference-instrumentation-claude-agent-sdk';
import { ROOT_CONTEXT, trace, type SpanContext } from '@opentelemetry/api';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-proto';
import { NodeTracerProvider, SimpleSpanProcessor, type ReadableSpan, type SpanProcessor } from '@opentelemetry/sdk-trace-node';

const url = process.env.PHOENIX_TRACES_URL;

/** Remembers each agent span, by session id, so the LLM spans can be attached under it. */
const agentSpans = new Map<string, { context: SpanContext; start: ReadableSpan['startTime']; end: ReadableSpan['endTime'] }>();
const rememberAgentSpans: SpanProcessor = {
  onStart() {},
  onEnd(span) {
    const session = span.attributes['session.id'];
    if (span.name === 'ClaudeAgent.query' && typeof session === 'string') {
      agentSpans.set(session, { context: span.spanContext(), start: span.startTime, end: span.endTime });
    }
  },
  forceFlush: async () => {},
  shutdown: async () => {},
};

const provider = new NodeTracerProvider({
  spanProcessors: url ? [rememberAgentSpans, new SimpleSpanProcessor(new OTLPTraceExporter({ url }))] : [],
});
provider.register();
const tracer = provider.getTracer('triage-agent');

/**
 * Phoenix computes costs only on LLM spans, from the model and the tokens. The instrumentation makes
 * AGENT and TOOL spans only, and counts no cache tokens. So, after each run, add one LLM span per model,
 * from the usage the SDK reports in its result message.
 */
function addLlmSpans(result: ClaudeAgentSDK.SDKResultMessage) {
  const agent = agentSpans.get(result.session_id);
  if (!agent) return;
  agentSpans.delete(result.session_id);
  const parent = trace.setSpanContext(ROOT_CONTEXT, agent.context);
  for (const [model, usage] of Object.entries(result.modelUsage)) {
    const prompt = usage.inputTokens + usage.cacheReadInputTokens + usage.cacheCreationInputTokens;
    const span = tracer.startSpan(
      `LLM ${model}`,
      {
        startTime: agent.start,
        attributes: {
          'openinference.span.kind': 'LLM',
          'llm.provider': 'anthropic',
          'llm.system': 'anthropic',
          'llm.model_name': model,
          'llm.token_count.prompt': prompt,
          'llm.token_count.prompt_details.cache_read': usage.cacheReadInputTokens,
          'llm.token_count.prompt_details.cache_write': usage.cacheCreationInputTokens,
          'llm.token_count.completion': usage.outputTokens,
          'llm.token_count.total': prompt + usage.outputTokens,
          // What the SDK says it cost. Phoenix computes its own cost from the tokens, and prices every
          // cache write at the 5-minute rate, so it shows less when the SDK wrote 1-hour cache.
          'sdk.cost_usd': usage.costUSD,
        },
      },
      parent,
    );
    span.end(agent.end);
  }
}

const sdk = url
  ? new ClaudeAgentSDKInstrumentation({ tracerProvider: provider }).manuallyInstrument(ClaudeAgentSDK)
  : ClaudeAgentSDK;

export const query: typeof ClaudeAgentSDK.query = (params) => {
  const run = sdk.query(params);
  if (!url) return run;
  const iterate = run[Symbol.asyncIterator].bind(run);
  run[Symbol.asyncIterator] = () => {
    const iterator = iterate();
    const next = iterator.next.bind(iterator);
    let result: ClaudeAgentSDK.SDKResultMessage | undefined;
    iterator.next = async (...args) => {
      const step = await next(...args);
      if (!step.done && step.value.type === 'result') result = step.value;
      if (step.done && result) addLlmSpans(result);
      return step;
    };
    return iterator;
  };
  return run;
};

export async function flushTraces(): Promise<void> {
  await provider.shutdown();
}
