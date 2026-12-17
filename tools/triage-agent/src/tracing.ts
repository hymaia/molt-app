/**
 * Tracing to a local Phoenix (npm run phoenix, then http://localhost:6006).
 *
 *   import { query, flushTraces } from './tracing.js';
 *
 * Use this query() instead of the one from @anthropic-ai/claude-agent-sdk: each call becomes a trace,
 * with one span per tool call. Call flushTraces() before your program exits.
 */
import * as ClaudeAgentSDK from '@anthropic-ai/claude-agent-sdk';
import { ClaudeAgentSDKInstrumentation } from '@arizeai/openinference-instrumentation-claude-agent-sdk';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-proto';
import { NodeTracerProvider, SimpleSpanProcessor } from '@opentelemetry/sdk-trace-node';

const url = process.env.PHOENIX_TRACES_URL;
const provider = new NodeTracerProvider({
  spanProcessors: url ? [new SimpleSpanProcessor(new OTLPTraceExporter({ url }))] : [],
});
provider.register();

const sdk = url
  ? new ClaudeAgentSDKInstrumentation({ tracerProvider: provider }).manuallyInstrument(ClaudeAgentSDK)
  : ClaudeAgentSDK;

export const query: typeof ClaudeAgentSDK.query = sdk.query;

export async function flushTraces(): Promise<void> {
  await provider.shutdown();
}
