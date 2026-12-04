package com.pausebeforeyoupost.app

import android.content.Context
import android.net.Uri
import android.database.Cursor
import android.provider.OpenableColumns
import java.io.File
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.time.Instant

data class ReportCategory(val id: String, val area: String, val label: String)
data class SubmissionReceipt(val referenceCode: String, val trackingCode: String, val warning: String, val submittedAt: String)
data class EvidenceUploadResult(val fileName: String, val localCopySaved: Boolean, val localCopyError: String? = null)
data class TrackingResult(val referenceCode: String, val status: String, val submittedAt: String, val updates: List<String>)

object ReportApi {
    private const val BASE_URL = "https://pimkmtudpdqunflyfrac.supabase.co"
    private const val PUBLISHABLE_KEY = "sb_publishable_akqxl8cDFy_-kN74bkhN1A_sqfZtVyT"

    private suspend fun post(body: JSONObject): JSONObject = withContext(Dispatchers.IO) {
        val connection = (URL("$BASE_URL/functions/v1/anonymous-reports").openConnection() as HttpURLConnection)
        try {
            connection.requestMethod = "POST"
            connection.connectTimeout = 15000
            connection.readTimeout = 20000
            connection.doOutput = true
            connection.setRequestProperty("Content-Type", "application/json")
            connection.setRequestProperty("apikey", PUBLISHABLE_KEY)
            connection.setRequestProperty("Authorization", "Bearer $PUBLISHABLE_KEY")
            connection.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
            val status = connection.responseCode
            val stream = if (status in 200..299) connection.inputStream else connection.errorStream
            val response = stream?.bufferedReader()?.use { it.readText() } ?: "{}"
            val json = JSONObject(response)
            if (status !in 200..299) {
                throw IllegalStateException(json.optString("error", "Request failed ($status)."))
            }
            json
        } finally {
            connection.disconnect()
        }
    }

    suspend fun categories(): List<ReportCategory> {
        val response = post(JSONObject().put("action", "categories"))
        val rows: JSONArray = response.optJSONArray("categories") ?: JSONArray()
        return (0 until rows.length()).mapNotNull { index ->
            val row = rows.optJSONObject(index) ?: return@mapNotNull null
            ReportCategory(
                id = row.optString("id"),
                area = row.optString("area"),
                label = row.optString("label")
            )
        }
    }

    suspend fun submit(area: String, categoryId: String, description: String): SubmissionReceipt {
        val response = post(
            JSONObject()
                .put("action", "submit")
                .put("area", area)
                .put("category_id", categoryId)
                .put("description", description)
                .put("urgency", "normal")
        )
        return SubmissionReceipt(
            referenceCode = response.getString("reference_code"),
            trackingCode = response.getString("tracking_code"),
            warning = response.optString("warning"),
            submittedAt = response.optString("created_at").ifBlank { Instant.now().toString() }
        )
    }

    suspend fun track(referenceCode: String, trackingCode: String): TrackingResult {
        val response = post(
            JSONObject()
                .put("action", "track")
                .put("reference_code", referenceCode)
                .put("tracking_code", trackingCode)
        )
        val updatesJson = response.optJSONArray("updates") ?: JSONArray()
        val updates = (0 until updatesJson.length()).mapNotNull { index ->
            val item = updatesJson.optJSONObject(index) ?: return@mapNotNull null
            item.optString("public_message").takeIf { it.isNotBlank() }
        }
        return TrackingResult(
            referenceCode = response.optString("reference_code"),
            status = response.optString("status"),
            submittedAt = response.optString("submitted_at"),
            updates = updates
        )
    }

    suspend fun uploadEvidence(context: Context, reference: String, trackingCode: String, uri: Uri, localReportId: String?, onProgress: (String) -> Unit = {}): EvidenceUploadResult = withContext(Dispatchers.IO) {
        onProgress("Checking file type and size…")
        val resolver = context.contentResolver
        val mime = resolver.getType(uri) ?: throw IllegalArgumentException("Unsupported file type.")
        val allowed = setOf("image/jpeg","image/png","image/webp","video/mp4","video/quicktime","application/pdf")
        if (mime !in allowed) throw IllegalArgumentException("Choose JPG, PNG, WEBP, MP4, MOV or PDF.")
        var filename = "evidence"
        resolver.query(uri,arrayOf(OpenableColumns.DISPLAY_NAME),null,null,null)?.use { if(it.moveToFirst()) filename=it.getString(0) ?: filename }
        val stagedFile = File.createTempFile("pbp-evidence-", ".upload", context.cacheDir)
        try {
            val size = resolver.openInputStream(uri)?.use { input ->
                stagedFile.outputStream().buffered().use { output ->
                    copyEvidenceWithinLimit(input, output, MAX_EVIDENCE_UPLOAD_BYTES)
                }
            } ?: throw IllegalStateException("Cannot read selected file.")
            if (size <= 0L) throw IllegalArgumentException("Choose a non-empty evidence file.")

            onProgress("Preparing a secure upload…")
            val prepared = post(JSONObject().put("action","evidence_prepare").put("reference_code",reference).put("tracking_code",trackingCode).put("file_name",filename).put("content_type",mime).put("byte_size",size))
            val uploadUrl = parseTrustedEvidenceUploadUrl(prepared.getString("signed_url"))
                ?: throw IllegalStateException("The evidence service returned an invalid upload URL.")
            onProgress("Uploading your file… Keep the app open.")
            val connection = uploadUrl.openConnection() as HttpURLConnection
            try {
                connection.requestMethod = "PUT"
                connection.connectTimeout = 20000
                connection.readTimeout = 120000
                connection.doOutput = true
                connection.instanceFollowRedirects = false
                connection.setRequestProperty("Content-Type", mime)
                connection.setFixedLengthStreamingMode(size)
                stagedFile.inputStream().buffered().use { input ->
                    connection.outputStream.use { output -> input.copyTo(output, 64 * 1024) }
                }
                if (connection.responseCode !in 200..299) throw IllegalStateException("Evidence upload failed.")
            } finally {
                connection.disconnect()
            }
            onProgress("Finalising the upload for moderator review…")
            post(JSONObject().put("action","evidence_complete").put("reference_code",reference).put("tracking_code",trackingCode).put("path",prepared.getString("path")))
            onProgress("Saving an encrypted copy on this phone…")
            if (localReportId == null) {
                EvidenceUploadResult(filename, false, "The report could not be saved to this phone, so this evidence has no local copy.")
            } else {
                try {
                    LocalReportStore.addEvidenceFile(context, localReportId, stagedFile, filename, mime)
                    EvidenceUploadResult(filename, true)
                } catch (e: CancellationException) {
                    throw e
                } catch (e: Exception) {
                    EvidenceUploadResult(filename, false, e.message ?: "Could not save an encrypted local copy.")
                }
            }
        } finally {
            stagedFile.delete()
        }
    }


    suspend fun messages(reference: String, trackingCode: String): List<Pair<String,String>> {
        val response=post(JSONObject().put("action","message_list").put("reference_code",reference).put("tracking_code",trackingCode))
        val rows=response.optJSONArray("messages") ?: JSONArray()
        return (0 until rows.length()).mapNotNull { i -> rows.optJSONObject(i)?.let { it.optString("sender_kind") to it.optString("message") } }
    }
    suspend fun sendMessage(reference: String, trackingCode: String, message: String) {
        post(JSONObject().put("action","message_send").put("reference_code",reference).put("tracking_code",trackingCode).put("message",message))
    }


    suspend fun addEvidenceLink(reference: String, trackingCode: String, link: String, label: String) {
        post(JSONObject().put("action","link_add").put("reference_code",reference).put("tracking_code",trackingCode).put("url",link.trim()).put("label",label.trim()))
    }

}
