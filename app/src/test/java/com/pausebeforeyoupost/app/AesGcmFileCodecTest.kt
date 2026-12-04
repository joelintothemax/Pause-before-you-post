package com.pausebeforeyoupost.app

import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import javax.crypto.spec.SecretKeySpec
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.fail
import org.junit.Test

class AesGcmFileCodecTest {
    private val codec = AesGcmFileCodec(SecretKeySpec(ByteArray(32) { (it + 1).toByte() }, "AES"))

    @Test
    fun encryptsAndDecryptsEvidenceWithoutWritingPlaintext() {
        val plaintext = "Sensitive incident details and tracking code PBP-SECRET".toByteArray(Charsets.UTF_8)
        val encryptedFile = File.createTempFile("pbp-encrypted-test", ".pbp")
        try {
            codec.encrypt(ByteArrayInputStream(plaintext), encryptedFile)

            assertFalse(encryptedFile.readBytes().toString(Charsets.UTF_8).contains("Sensitive incident details"))
            val restored = ByteArrayOutputStream()
            codec.decrypt(encryptedFile, restored)
            assertArrayEquals(plaintext, restored.toByteArray())
        } finally {
            encryptedFile.delete()
        }
    }

    @Test
    fun rejectsTamperedCiphertext() {
        val encryptedFile = File.createTempFile("pbp-tampered-test", ".pbp")
        try {
            codec.encrypt(ByteArrayInputStream("authenticated report".toByteArray()), encryptedFile)
            val tampered = encryptedFile.readBytes()
            tampered[tampered.lastIndex] = (tampered.last().toInt() xor 0x01).toByte()
            encryptedFile.writeBytes(tampered)

            try {
                codec.decrypt(encryptedFile, ByteArrayOutputStream())
                fail("Expected AES-GCM authentication to reject modified ciphertext")
            } catch (_: Exception) {
                // A modified GCM tag is surfaced by the JCE stream as an authentication error.
            }
        } finally {
            encryptedFile.delete()
        }
    }
}
