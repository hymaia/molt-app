package com.molt.seed

import com.molt.repository.ClientRepository
import com.molt.repository.MissionRepository
import com.molt.repository.TalentRepository
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest

@SpringBootTest(
    properties = [
        "molt.demo-data=false",
        "spring.datasource.url=jdbc:h2:mem:molt-empty;DB_CLOSE_DELAY=-1",
    ]
)
class DemoDataDisabledTest {

    @Autowired
    private lateinit var talentRepository: TalentRepository

    @Autowired
    private lateinit var clientRepository: ClientRepository

    @Autowired
    private lateinit var missionRepository: MissionRepository

    @Test
    fun startsWithAnEmptyMarketplace() {
        assertEquals(0, talentRepository.count())
        assertEquals(0, clientRepository.count())
        assertEquals(0, missionRepository.count())
    }
}
