package com.molt.service

import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Component

/**
 * Client for the payments provider (sandbox). The key is a local secret:
 * it lives in apps/api/.env, never in git. Copy .env.example to .env to get one.
 */
@Component
class PaymentsClient(@Value("\${MOLT_PAYMENTS_API_KEY}") private val apiKey: String) {

    init {
        require(apiKey.startsWith("sk_test_")) { "MOLT_PAYMENTS_API_KEY must be a sandbox key (sk_test_...)" }
    }

    fun isConfigured(): Boolean = apiKey.isNotBlank()
}
