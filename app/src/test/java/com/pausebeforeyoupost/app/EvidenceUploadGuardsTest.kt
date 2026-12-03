package com.pausebeforeyoupost.app

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream

class EvidenceUploadGuardsTest {
    @Test
    fun copiesUnknownLengthStreamWhenWithinLimit() {
        val content = byteArrayOf(1, 2, 3, 4)
        val output = ByteArrayOutputStream()

        val copied = copyEvidenceWithinLimit(ByteArrayInputStream(content), output, 4)

        assertEquals(4L, copied)
        assertArrayEquals(content, output.toByteArray())
    }

    @Test
    fun stopsAtConfiguredLimitWhenStreamIsTooLarge() {
        val output = ByteArrayOutputStream()

        try {
            copyEvidenceWithinLimit(ByteArrayInputStream(byteArrayOf(1, 2, 3, 4, 5)), output, 4)
            throw AssertionError("Expected oversized input to be rejected")
        } catch (error: IllegalArgumentException) {
            assertEquals("Evidence file exceeds the allowed size limit.", error.message)
        }

        assertArrayEquals(byteArrayOf(1, 2, 3, 4), output.toByteArray())
    }

    @Test
    fun acceptsOnlyHttpsSignedUploadUrlsForEvidenceBucket() {
        assertNotNull(parseTrustedEvidenceUploadUrl(
            "https://pimkmtudpdqunflyfrac.supabase.co/storage/v1/object/upload/sign/report-evidence/case/file?token=abc",
        ))
        listOf(
            "http://pimkmtudpdqunflyfrac.supabase.co/storage/v1/object/upload/sign/report-evidence/a?token=abc",
            "https://attacker.example/storage/v1/object/upload/sign/report-evidence/a?token=abc",
            "https://pimkmtudpdqunflyfrac.supabase.co/storage/v1/object/upload/sign/other/a?token=abc",
            "https://user:pass@pimkmtudpdqunflyfrac.supabase.co/storage/v1/object/upload/sign/report-evidence/a?token=abc",
            "https://pimkmtudpdqunflyfrac.supabase.co:8443/storage/v1/object/upload/sign/report-evidence/a?token=abc",
            "https://pimkmtudpdqunflyfrac.supabase.co/storage/v1/object/upload/sign/report-evidence/a?token=abc#fragment",
        ).forEach { assertNull("Expected $it to be rejected", parseTrustedEvidenceUploadUrl(it)) }
    }
}
