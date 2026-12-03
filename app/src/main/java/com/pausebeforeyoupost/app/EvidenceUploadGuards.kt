package com.pausebeforeyoupost.app

import java.io.InputStream
import java.io.OutputStream
import java.net.URL

internal const val MAX_EVIDENCE_UPLOAD_BYTES = 100L * 1024L * 1024L

internal fun copyEvidenceWithinLimit(input: InputStream, output: OutputStream, maxBytes: Long): Long {
    require(maxBytes >= 0L) { "maxBytes must not be negative." }

    val buffer = ByteArray(64 * 1024)
    var copied = 0L
    while (true) {
        val count = input.read(buffer)
        if (count < 0) return copied
        if (count == 0) continue
        val remaining = maxBytes - copied
        if (count.toLong() > remaining) {
            if (remaining > 0L) output.write(buffer, 0, remaining.toInt())
            throw IllegalArgumentException("Evidence file exceeds the allowed size limit.")
        }
        output.write(buffer, 0, count)
        copied += count
    }
}

internal fun parseTrustedEvidenceUploadUrl(value: String): URL? {
    val url = runCatching { URL(value) }.getOrNull() ?: return null
    return url.takeIf {
        it.protocol.equals("https", ignoreCase = true) &&
            it.host.equals("pimkmtudpdqunflyfrac.supabase.co", ignoreCase = true) &&
            (it.port == -1 || it.port == 443) &&
            it.userInfo == null &&
            it.ref == null &&
            it.path.startsWith("/storage/v1/object/upload/sign/report-evidence/")
    }
}
