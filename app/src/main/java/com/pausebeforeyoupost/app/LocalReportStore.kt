package com.pausebeforeyoupost.app

import android.content.Context
import android.os.StatFs
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.IOException
import java.io.InputStream
import java.io.OutputStream
import java.nio.file.AtomicMoveNotSupportedException
import java.nio.file.Files
import java.nio.file.StandardCopyOption
import java.security.KeyStore
import java.util.UUID
import javax.crypto.Cipher
import javax.crypto.CipherInputStream
import javax.crypto.CipherOutputStream
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

internal data class SavedEvidenceFile(
    val id: String,
    val fileName: String,
    val contentType: String,
    val byteSize: Long
)

internal data class SavedEvidenceLink(
    val url: String,
    val label: String
)

internal data class SavedReport(
    val id: String,
    val area: String,
    val categoryId: String,
    val category: String,
    val description: String,
    val urgency: String,
    val referenceCode: String,
    val trackingCode: String,
    val submittedAt: String,
    val warning: String,
    val evidenceFiles: List<SavedEvidenceFile> = emptyList(),
    val evidenceLinks: List<SavedEvidenceLink> = emptyList()
)

/**
 * Stores report metadata and evidence only in app-private files. Each report is encrypted with
 * its own non-exportable Android Keystore AES-GCM key so deleting a report also permits key erasure.
 */
internal object LocalReportStore {
    private const val ROOT_DIRECTORY = "saved_reports"
    private const val METADATA_FILE = "report.pbp"
    private const val KEYSTORE_PROVIDER = "AndroidKeyStore"
    private const val KEY_ALIAS_PREFIX = "pbp_report_"
    private const val MAX_EVIDENCE_BYTES = 100L * 1024L * 1024L
    private val lock = Any()

    suspend fun saveReport(
        context: Context,
        area: String,
        categoryId: String,
        category: String,
        description: String,
        receipt: SubmissionReceipt
    ): String = withContext(Dispatchers.IO) {
        synchronized(lock) {
            val appContext = context.applicationContext
            val id = UUID.randomUUID().toString()
            val directory = reportDirectory(appContext, id)
            if (!directory.mkdirs()) throw IOException("Could not create the encrypted report folder.")
            val report = SavedReport(
                id = id,
                area = area,
                categoryId = categoryId,
                category = category,
                description = description,
                urgency = "normal",
                referenceCode = receipt.referenceCode,
                trackingCode = receipt.trackingCode,
                submittedAt = receipt.submittedAt,
                warning = receipt.warning
            )
            try {
                writeReport(appContext, report, createKey = true)
                id
            } catch (error: Exception) {
                deleteKey(id)
                directory.deleteRecursively()
                throw error
            }
        }
    }

    suspend fun addEvidenceFile(
        context: Context,
        reportId: String,
        sourceFile: File,
        displayName: String,
        contentType: String
    ): SavedEvidenceFile = withContext(Dispatchers.IO) {
        synchronized(lock) {
            require(sourceFile.isFile && sourceFile.length() in 1..MAX_EVIDENCE_BYTES) {
                "The evidence file is missing or exceeds the 100 MB local-copy limit."
            }
            val appContext = context.applicationContext
            val report = readReport(appContext, reportId)
            val availableBytes = StatFs(appContext.filesDir.absolutePath).availableBytes
            if (availableBytes < sourceFile.length() + 4096L) {
                throw IOException("There is not enough free phone storage for an encrypted evidence copy.")
            }

            val evidenceId = UUID.randomUUID().toString()
            val evidenceDirectory = File(reportDirectory(appContext, reportId), "evidence")
            if (!evidenceDirectory.exists() && !evidenceDirectory.mkdirs()) {
                throw IOException("Could not create the encrypted evidence folder.")
            }
            val destination = File(evidenceDirectory, "$evidenceId.pbp")
            val temporary = File(evidenceDirectory, "$evidenceId.tmp")
            val entry = SavedEvidenceFile(
                id = evidenceId,
                fileName = safeDisplayName(displayName),
                contentType = contentType,
                byteSize = sourceFile.length()
            )
            try {
                codec(appContext, reportId, createKey = false).encrypt(FileInputStream(sourceFile), temporary)
                moveAtomically(temporary, destination)
                writeReport(appContext, report.copy(evidenceFiles = report.evidenceFiles + entry), createKey = false)
                entry
            } catch (error: Exception) {
                temporary.delete()
                destination.delete()
                throw error
            }
        }
    }

    suspend fun addEvidenceLink(
        context: Context,
        reportId: String,
        url: String,
        label: String
    ) = withContext(Dispatchers.IO) {
        synchronized(lock) {
            val appContext = context.applicationContext
            val report = readReport(appContext, reportId)
            val safeUrl = url.trim().take(2048)
            require(safeUrl.startsWith("https://", ignoreCase = true)) { "Only HTTPS evidence links can be saved." }
            val link = SavedEvidenceLink(safeUrl, label.trim().take(160))
            writeReport(appContext, report.copy(evidenceLinks = report.evidenceLinks + link), createKey = false)
        }
    }

    suspend fun list(context: Context): List<SavedReport> = withContext(Dispatchers.IO) {
        synchronized(lock) {
            val root = rootDirectory(context.applicationContext)
            root.listFiles().orEmpty()
                .filter { it.isDirectory && isValidId(it.name) }
                .map { readReport(context.applicationContext, it.name) }
                .sortedByDescending { it.submittedAt }
        }
    }

    suspend fun delete(context: Context, reportId: String) = withContext(Dispatchers.IO) {
        synchronized(lock) {
            val appContext = context.applicationContext
            val directory = reportDirectory(appContext, reportId)
            deleteKey(reportId)
            if (directory.exists() && !directory.deleteRecursively()) {
                throw IOException("The encryption key was removed, but some local files could not be deleted.")
            }
        }
    }

    private fun readReport(context: Context, id: String): SavedReport {
        val file = File(reportDirectory(context, id), METADATA_FILE)
        if (!file.isFile) throw IOException("A saved report could not be read from this phone.")
        val bytes = ByteArrayOutputStream().use { output ->
            codec(context, id, createKey = false).decrypt(file, output)
            output.toByteArray()
        }
        val json = JSONObject(bytes.toString(Charsets.UTF_8.name()))
        val filesJson = json.optJSONArray("evidenceFiles") ?: JSONArray()
        val files = (0 until filesJson.length()).mapNotNull { index ->
            val item = filesJson.optJSONObject(index) ?: return@mapNotNull null
            SavedEvidenceFile(
                id = item.getString("id"),
                fileName = item.getString("fileName"),
                contentType = item.getString("contentType"),
                byteSize = item.getLong("byteSize")
            )
        }
        val linksJson = json.optJSONArray("evidenceLinks") ?: JSONArray()
        val links = (0 until linksJson.length()).mapNotNull { index ->
            val item = linksJson.optJSONObject(index) ?: return@mapNotNull null
            SavedEvidenceLink(item.getString("url"), item.optString("label"))
        }
        return SavedReport(
            id = json.getString("id"),
            area = json.getString("area"),
            categoryId = json.getString("categoryId"),
            category = json.getString("category"),
            description = json.getString("description"),
            urgency = json.getString("urgency"),
            referenceCode = json.getString("referenceCode"),
            trackingCode = json.getString("trackingCode"),
            submittedAt = json.getString("submittedAt"),
            warning = json.optString("warning"),
            evidenceFiles = files,
            evidenceLinks = links
        )
    }

    private fun writeReport(context: Context, report: SavedReport, createKey: Boolean) {
        val directory = reportDirectory(context, report.id)
        if (!directory.exists() && !directory.mkdirs()) throw IOException("Could not create the encrypted report folder.")
        val temporary = File(directory, "$METADATA_FILE.tmp")
        val destination = File(directory, METADATA_FILE)
        try {
            val json = JSONObject()
                .put("id", report.id)
                .put("area", report.area)
                .put("categoryId", report.categoryId)
                .put("category", report.category)
                .put("description", report.description)
                .put("urgency", report.urgency)
                .put("referenceCode", report.referenceCode)
                .put("trackingCode", report.trackingCode)
                .put("submittedAt", report.submittedAt)
                .put("warning", report.warning)
                .put("evidenceFiles", JSONArray().apply {
                    report.evidenceFiles.forEach { item ->
                        put(JSONObject().put("id", item.id).put("fileName", item.fileName)
                            .put("contentType", item.contentType).put("byteSize", item.byteSize))
                    }
                })
                .put("evidenceLinks", JSONArray().apply {
                    report.evidenceLinks.forEach { item ->
                        put(JSONObject().put("url", item.url).put("label", item.label))
                    }
                })
            codec(context, report.id, createKey).encrypt(
                ByteArrayInputStream(json.toString().toByteArray(Charsets.UTF_8)),
                temporary
            )
            moveAtomically(temporary, destination)
        } finally {
            temporary.delete()
        }
    }

    private fun codec(context: Context, reportId: String, createKey: Boolean): AesGcmFileCodec =
        AesGcmFileCodec(getOrCreateKey(context, reportId, createKey))

    private fun getOrCreateKey(context: Context, reportId: String, create: Boolean): SecretKey {
        val store = KeyStore.getInstance(KEYSTORE_PROVIDER).apply { load(null) }
        val alias = keyAlias(reportId)
        if (store.containsAlias(alias)) return store.getKey(alias, null) as? SecretKey
            ?: throw IOException("The local encryption key is unavailable.")
        if (!create) throw IOException("The encryption key for a saved report is missing.")
        val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, KEYSTORE_PROVIDER)
        generator.init(
            KeyGenParameterSpec.Builder(
                alias,
                KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT
            )
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .setRandomizedEncryptionRequired(true)
                .build()
        )
        return generator.generateKey()
    }

    private fun deleteKey(reportId: String) {
        val store = KeyStore.getInstance(KEYSTORE_PROVIDER).apply { load(null) }
        val alias = keyAlias(reportId)
        if (store.containsAlias(alias)) store.deleteEntry(alias)
    }

    private fun keyAlias(id: String): String {
        require(isValidId(id)) { "Invalid saved report identifier." }
        return KEY_ALIAS_PREFIX + id.replace("-", "")
    }

    private fun rootDirectory(context: Context): File = File(context.filesDir, ROOT_DIRECTORY).also {
        if (!it.exists() && !it.mkdirs()) throw IOException("Could not create local report storage.")
    }

    private fun reportDirectory(context: Context, id: String): File {
        require(isValidId(id)) { "Invalid saved report identifier." }
        return File(rootDirectory(context), id)
    }

    private fun isValidId(id: String): Boolean = runCatching { UUID.fromString(id) }.isSuccess

    private fun safeDisplayName(name: String): String {
        val leaf = name.replace('\\', '/').substringAfterLast('/').trim().take(120)
        return leaf.ifBlank { "evidence" }
    }

    private fun moveAtomically(source: File, destination: File) {
        try {
            Files.move(source.toPath(), destination.toPath(), StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING)
        } catch (_: AtomicMoveNotSupportedException) {
            Files.move(source.toPath(), destination.toPath(), StandardCopyOption.REPLACE_EXISTING)
        }
    }
}

/** Streaming AES-GCM file codec. The IV and version marker are stored before ciphertext. */
internal class AesGcmFileCodec(private val key: SecretKey) {
    fun encrypt(input: InputStream, destination: File) {
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, key)
        val iv = cipher.iv
        require(iv.size == IV_BYTES) { "Unexpected AES-GCM IV size." }
        destination.parentFile?.let { parent ->
            if (!parent.exists() && !parent.mkdirs()) throw IOException("Could not create the encrypted file folder.")
        }
        input.use { source ->
            FileOutputStream(destination).use { rawOutput ->
                rawOutput.write(MAGIC)
                rawOutput.write(iv.size)
                rawOutput.write(iv)
                CipherOutputStream(rawOutput, cipher).use { encryptedOutput -> source.copyTo(encryptedOutput, BUFFER_SIZE) }
            }
        }
    }

    fun decrypt(source: File, output: OutputStream) {
        FileInputStream(source).use { rawInput ->
            val magic = ByteArray(MAGIC.size)
            readFully(rawInput, magic)
            if (!magic.contentEquals(MAGIC)) throw IOException("Unsupported local report file format.")
            val ivLength = rawInput.read()
            if (ivLength != IV_BYTES) throw IOException("Invalid encrypted report header.")
            val iv = ByteArray(ivLength)
            readFully(rawInput, iv)
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(TAG_BITS, iv))
            CipherInputStream(rawInput, cipher).use { decryptedInput -> decryptedInput.copyTo(output, BUFFER_SIZE) }
        }
    }

    private fun readFully(input: InputStream, bytes: ByteArray) {
        var offset = 0
        while (offset < bytes.size) {
            val read = input.read(bytes, offset, bytes.size - offset)
            if (read < 0) throw IOException("Truncated encrypted report file.")
            offset += read
        }
    }

    private companion object {
        const val IV_BYTES = 12
        const val TAG_BITS = 128
        const val BUFFER_SIZE = 64 * 1024
        val MAGIC = "PBP1".toByteArray(Charsets.US_ASCII)
    }
}
