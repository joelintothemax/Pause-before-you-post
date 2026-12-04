package com.pausebeforeyoupost.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.text.AnnotatedString
import android.provider.OpenableColumns
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

private val Ink = Color(0xFF17243A)
private val Purple = Color(0xFF6558D3)
private val Teal = Color(0xFF1C9B91)
private val Canvas = Color(0xFFF5F6FA)
private val Muted = Color(0xFF687386)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { PauseApp() }
    }
}

private enum class Screen { HOME, REPORT, TRACK, LEARN, HELP, SAVED }
private enum class ReportArea { SCHOOL, SOCIAL }

@Composable
private fun PauseApp() {
    var screen by remember { mutableStateOf(Screen.HOME) }
    var reportArea by remember { mutableStateOf(ReportArea.SCHOOL) }

    MaterialTheme(
        colorScheme = lightColorScheme(
            primary = Purple,
            secondary = Teal,
            background = Canvas,
            surface = Color.White,
            onSurface = Ink
        )
    ) {
        Scaffold(
            containerColor = Canvas,
            bottomBar = {
                NavigationBar(containerColor = Color.White) {
                    val items = listOf(
                        Triple(Screen.HOME, "Home", Icons.Default.Home),
                        Triple(Screen.REPORT, "Report", Icons.Default.AddCircle),
                        Triple(Screen.TRACK, "Track", Icons.Default.Search),
                        Triple(Screen.LEARN, "Learn", Icons.Default.MenuBook),
                        Triple(Screen.HELP, "Help", Icons.Default.HelpOutline)
                    )
                    items.forEach { (target, label, icon) ->
                        NavigationBarItem(
                            selected = screen == target,
                            onClick = { screen = target },
                            icon = { Icon(icon, contentDescription = label) },
                            label = { Text(label, fontSize = 10.sp) },
                            colors = NavigationBarItemDefaults.colors(
                                selectedIconColor = Purple,
                                selectedTextColor = Purple,
                                unselectedIconColor = Muted,
                                unselectedTextColor = Muted,
                                indicatorColor = Color(0xFFEEECFF)
                            )
                        )
                    }
                }
            }
        ) { padding ->
            when (screen) {
                Screen.HOME -> HomeScreen(
                    modifier = Modifier.padding(padding),
                    onReport = { area -> reportArea = area; screen = Screen.REPORT },
                    onTrack = { screen = Screen.TRACK },
                    onSaved = { screen = Screen.SAVED }
                )
                Screen.REPORT -> ReportScreen(
                    modifier = Modifier.padding(padding),
                    initialArea = reportArea
                )
                Screen.TRACK -> TrackScreen(Modifier.padding(padding))
                Screen.LEARN -> LearnScreen(Modifier.padding(padding))
                Screen.HELP -> HelpScreen(Modifier.padding(padding))
                Screen.SAVED -> SavedReportsScreen(
                    modifier = Modifier.padding(padding),
                    onBack = { screen = Screen.HOME }
                )
            }
        }
    }
}

@Composable
private fun HomeScreen(
    modifier: Modifier = Modifier,
    onReport: (ReportArea) -> Unit,
    onTrack: () -> Unit,
    onSaved: () -> Unit
) {
    Column(
        modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp, vertical = 18.dp),
        verticalArrangement = Arrangement.spacedBy(18.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier.size(46.dp).background(Purple, RoundedCornerShape(15.dp)),
                contentAlignment = Alignment.Center
            ) {
                Icon(Icons.Default.RecordVoiceOver, contentDescription = "Pause Before You Post", tint = Color.White)
            }
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text("Pause Before You Post", color = Ink, fontWeight = FontWeight.ExtraBold, fontSize = 17.sp)
                Text("A safer space to speak up", color = Muted, fontSize = 12.sp)
            }
            Surface(color = Color(0xFFE9F6F2), shape = RoundedCornerShape(50)) {
                Row(Modifier.padding(horizontal = 10.dp, vertical = 7.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Default.Lock, contentDescription = null, tint = Teal, modifier = Modifier.size(13.dp))
                    Spacer(Modifier.width(5.dp))
                    Text("Private", color = Teal, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                }
            }
        }

        Column(
            Modifier.fillMaxWidth().background(Ink, RoundedCornerShape(24.dp)).padding(22.dp),
            verticalArrangement = Arrangement.spacedBy(11.dp)
        ) {
            Text("You deserve to feel safe.", color = Color.White, fontSize = 26.sp, fontWeight = FontWeight.Bold, lineHeight = 32.sp)
            Text(
                "If something harmful is happening at school or online, you can tell our moderation team here.",
                color = Color(0xFFD9DFEA), fontSize = 14.sp, lineHeight = 21.sp
            )
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Default.Shield, contentDescription = null, tint = Color(0xFF8DE0D1), modifier = Modifier.size(17.dp))
                Spacer(Modifier.width(7.dp))
                Text("You can make a report without creating an account.", color = Color(0xFFBFECE4), fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            }
        }

        Column(verticalArrangement = Arrangement.spacedBy(5.dp)) {
            Text("How can we help?", color = Ink, fontSize = 20.sp, fontWeight = FontWeight.Bold)
            Text("Choose the option that best describes your situation.", color = Muted, fontSize = 13.sp)
        }
        ReportChoice(
            "At school",
            "Bullying, harassment, threats or misconduct",
            Icons.Default.School, Purple
        ) { onReport(ReportArea.SCHOOL) }
        ReportChoice(
            "On social media",
            "Cyberbullying, impersonation, blackmail or abuse",
            Icons.Default.PhoneAndroid, Teal
        ) { onReport(ReportArea.SOCIAL) }

        Column(verticalArrangement = Arrangement.spacedBy(9.dp)) {
            Text("Already made a report?", color = Ink, fontSize = 16.sp, fontWeight = FontWeight.Bold)
            OutlinedButton(onClick = onTrack, modifier = Modifier.fillMaxWidth().height(52.dp)) {
                Icon(Icons.Default.Search, contentDescription = null)
                Spacer(Modifier.width(8.dp))
                Text("Check my report")
            }
            OutlinedButton(onClick = onSaved, modifier = Modifier.fillMaxWidth().height(52.dp)) {
                Icon(Icons.Default.FolderOpen, contentDescription = null)
                Spacer(Modifier.width(8.dp))
                Text("Saved reports on this phone")
            }
        }

        Surface(color = Color.White, shape = RoundedCornerShape(15.dp)) {
            Row(Modifier.fillMaxWidth().padding(14.dp), verticalAlignment = Alignment.Top) {
                Icon(Icons.Default.Info, contentDescription = null, tint = Purple, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(9.dp))
                Text(
                    "Keep your private tracking code somewhere safe. You will need it to check updates and message the moderation team.",
                    color = Muted, fontSize = 12.sp, lineHeight = 18.sp
                )
            }
        }
        Text(
            "If you are in immediate danger, contact local emergency services or someone you trust. This app is not an emergency service.",
            color = Muted, fontSize = 11.sp, lineHeight = 17.sp
        )
    }
}

@Composable
private fun ReportChoice(
    title: String,
    subtitle: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    tint: Color,
    onClick: () -> Unit
) {
    Card(onClick = onClick, shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = Color.White)) {
        Row(Modifier.fillMaxWidth().padding(17.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.size(48.dp).background(tint.copy(alpha = .12f), RoundedCornerShape(15.dp)), contentAlignment = Alignment.Center) {
                Icon(icon, null, tint = tint, modifier = Modifier.size(25.dp))
            }
            Spacer(Modifier.width(14.dp))
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(title, color = Ink, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                Text(subtitle, color = Muted, fontSize = 12.sp, lineHeight = 17.sp)
            }
            Icon(Icons.Default.ChevronRight, null, tint = Muted)
        }
    }
}

@Composable
private fun ReportScreen(modifier: Modifier = Modifier, initialArea: ReportArea) {
    val context = LocalContext.current
    val clipboard = LocalClipboardManager.current
    val scope = rememberCoroutineScope()
    var area by remember(initialArea) { mutableStateOf(initialArea) }
    var categories by remember { mutableStateOf<List<ReportCategory>>(emptyList()) }
    var selectedCategory by remember { mutableStateOf<ReportCategory?>(null) }
    var description by remember { mutableStateOf("") }
    var loadingCategories by remember { mutableStateOf(true) }
    var categoryLoadError by remember { mutableStateOf<String?>(null) }
    var submitting by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var receipt by remember { mutableStateOf<SubmissionReceipt?>(null) }
    var savedReportId by remember { mutableStateOf<String?>(null) }
    var localSaveMessage by remember { mutableStateOf<String?>(null) }

    suspend fun loadCategories() {
        loadingCategories = true
        categoryLoadError = null
        categories = emptyList()
        try {
            categories = ReportApi.categories()
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            categoryLoadError = e.message ?: "Could not load report categories."
        } finally {
            loadingCategories = false
        }
    }

    LaunchedEffect(Unit) { loadCategories() }

    val areaKey = if (area == ReportArea.SCHOOL) "school" else "social_media"
    val visibleCategories = categories.filter { it.area == areaKey }

    Column(modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp), verticalArrangement = Arrangement.spacedBy(15.dp)) {
        Text("Make a report", color = Ink, fontSize = 26.sp, fontWeight = FontWeight.Bold)
        Text("This usually takes just a few minutes. You do not need an account.", color = Muted, fontSize = 13.sp)
        Surface(color = Color(0xFFEEECFF), shape = RoundedCornerShape(12.dp)) { Text("STEP 1 OF 2  ·  Tell us what happened", Modifier.fillMaxWidth().padding(12.dp), color = Purple, fontSize = 12.sp, fontWeight = FontWeight.Bold) }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(selected = area == ReportArea.SCHOOL, onClick = { area = ReportArea.SCHOOL; selectedCategory = null; receipt = null; savedReportId = null; localSaveMessage = null }, label = { Text("School") })
            FilterChip(selected = area == ReportArea.SOCIAL, onClick = { area = ReportArea.SOCIAL; selectedCategory = null; receipt = null; savedReportId = null; localSaveMessage = null }, label = { Text("Social media") })
        }
        Text("Where did it happen?", color = Ink, fontWeight = FontWeight.Bold)
        Text("Choose the area that fits best.", color = Muted, fontSize = 12.sp)
        if (loadingCategories) {
            CircularProgressIndicator(modifier = Modifier.size(24.dp))
        } else if (categoryLoadError != null) {
            Text(categoryLoadError!!, color = Color(0xFFB3261E), fontSize = 13.sp)
            OutlinedButton(onClick = { scope.launch { loadCategories() } }, modifier = Modifier.fillMaxWidth()) {
                Text("Retry loading categories")
            }
        } else {
            visibleCategories.forEach { item ->
                FilterChip(
                    selected = selectedCategory?.id == item.id,
                    onClick = {
                        selectedCategory = item
                        error = null
                        receipt = null
                        savedReportId = null
                        localSaveMessage = null
                    },
                    label = { Text(item.label) }
                )
            }
            if (visibleCategories.isEmpty()) Text("No categories are available right now.", color = Muted)
        }
        Surface(color = Color(0xFFEEECFF), shape = RoundedCornerShape(12.dp)) { Text("STEP 2 OF 2  ·  Describe the incident", Modifier.fillMaxWidth().padding(12.dp), color = Purple, fontSize = 12.sp, fontWeight = FontWeight.Bold) }
        Text("What happened?", color = Ink, fontWeight = FontWeight.Bold)
        Text("Share only the details needed to explain the situation.", color = Muted, fontSize = 12.sp)
        OutlinedTextField(
            value = description,
            onValueChange = { description = it; receipt = null; savedReportId = null; localSaveMessage = null },
            modifier = Modifier.fillMaxWidth(),
            minLines = 5,
            placeholder = { Text("Tell us what happened. Avoid including your name or contact details if you want to remain anonymous.") }
        )
        Text("Please write at least 20 characters. Avoid names, phone numbers or other identifying details unless they are essential.", color = Muted, fontSize = 12.sp)
        if (error != null) Text(error!!, color = Color(0xFFB3261E), fontSize = 13.sp)
        if (receipt != null) {
            Card(colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(16.dp)) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(9.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.CheckCircle, contentDescription = null, tint = Teal)
                        Spacer(Modifier.width(8.dp))
                        Text("Your report has been submitted", color = Teal, fontWeight = FontWeight.Bold, fontSize = 17.sp)
                    }
                    Text("Save these details. You will need both to check your report later.", color = Muted, fontSize = 12.sp, lineHeight = 18.sp)
                    Text("Reference number", color = Muted, fontSize = 12.sp)
                    Text(receipt!!.referenceCode, color = Ink, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                    TextButton(onClick = { clipboard.setText(AnnotatedString(receipt!!.referenceCode)) }) { Text("Copy reference number") }
                    Text("Private tracking code — save this now", color = Muted, fontSize = 12.sp)
                    Text(receipt!!.trackingCode, color = Ink, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                    TextButton(onClick = { clipboard.setText(AnnotatedString(receipt!!.trackingCode)) }) { Text("Copy private tracking code") }
                    if (receipt!!.warning.isNotBlank()) Text(receipt!!.warning, color = Color(0xFF9B4B35), fontSize = 12.sp)
                    if (localSaveMessage != null) {
                        Text(localSaveMessage!!, color = if (savedReportId != null) Teal else Color(0xFF9B4B35), fontSize = 12.sp)
                    }
                }
            }
        }
        if (receipt != null) EvidenceUploadPanel(receipt!!, savedReportId, archivePending = submitting)

        Button(
            onClick = {
                val chosen = selectedCategory ?: return@Button
                submitting = true
                error = null
                scope.launch {
                    try {
                        val submittedDescription = description.trim()
                        val submittedReceipt = ReportApi.submit(areaKey, chosen.id, submittedDescription)
                        receipt = submittedReceipt
                        description = ""
                        selectedCategory = null
                        savedReportId = null
                        localSaveMessage = "Saving an encrypted copy on this phone…"
                        try {
                            savedReportId = LocalReportStore.saveReport(
                                context,
                                areaKey,
                                chosen.id,
                                chosen.label,
                                submittedDescription,
                                submittedReceipt
                            )
                            localSaveMessage = "Encrypted copy saved on this phone, including the tracking code. You can find it from Home → Saved reports."
                        } catch (e: CancellationException) {
                            throw e
                        } catch (e: Exception) {
                            localSaveMessage = "Your report was submitted, but its local copy could not be saved: ${e.message ?: "phone storage or encryption was unavailable"}. Keep the tracking code above."
                        }
                    } catch (e: CancellationException) {
                        throw e
                    } catch (e: Exception) {
                        error = e.message ?: "Could not submit the report."
                    } finally {
                        submitting = false
                    }
                }
            },
            enabled = !submitting && !loadingCategories && selectedCategory != null && description.trim().length >= 20,
            modifier = Modifier.fillMaxWidth().height(54.dp),
            shape = RoundedCornerShape(15.dp)
        ) {
            if (submitting) CircularProgressIndicator(modifier = Modifier.size(20.dp), strokeWidth = 2.dp, color = Color.White)
            else Text("Submit anonymous report")
        }
        Text("For immediate danger, contact emergency services or a trusted person. This app is not an emergency response service.", color = Muted, fontSize = 12.sp)
    }
}



private fun evidenceDisplayName(context: android.content.Context, uri: android.net.Uri): String {
    return try {
        context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
            if (cursor.moveToFirst()) cursor.getString(0)?.takeIf { it.isNotBlank() } else null
        } ?: "Selected evidence"
    } catch (_: Exception) {
        "Selected evidence"
    }
}

@Composable
private fun EvidenceUploadPanel(receipt: SubmissionReceipt, localReportId: String?, archivePending: Boolean) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var selected by remember { mutableStateOf<android.net.Uri?>(null) }
    var selectedName by remember { mutableStateOf<String?>(null) }
    var uploading by remember { mutableStateOf(false) }
    var uploadStage by remember { mutableStateOf<String?>(null) }
    var message by remember { mutableStateOf<String?>(null) }
    var messageWarning by remember { mutableStateOf(false) }
    var evidenceLink by remember { mutableStateOf("") }
    var linkLabel by remember { mutableStateOf("") }
    var savingLink by remember { mutableStateOf(false) }
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        selected = uri
        selectedName = uri?.let { evidenceDisplayName(context, it) }
        message = if (uri != null) "Ready to upload. Your file has not been sent yet." else null
        messageWarning = false
        uploadStage = null
    }
    Card(colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(16.dp)) {
        Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text("Attach evidence", color = Ink, fontWeight = FontWeight.Bold, fontSize = 17.sp)
            Text("Photos, screenshots, videos or PDF files. Maximum 100 MB per file. Add files one at a time; you can repeat this for more evidence. Do not upload intimate images or child sexual exploitation material.", color = Muted, fontSize = 12.sp)
            Text("Uploaded files and evidence links are also copied into encrypted, private storage on this phone when available. You can remove the local copy from Saved reports.", color = Muted, fontSize = 12.sp)
            OutlinedButton(enabled = !archivePending, onClick = { picker.launch(arrayOf("image/jpeg","image/png","image/webp","video/mp4","video/quicktime","application/pdf")) }, modifier = Modifier.fillMaxWidth()) {
                Text(if (selected == null) "Choose evidence file" else "Choose a different file")
            }
            if (selected != null) {
                Surface(color = Color(0xFFF2F3F8), shape = RoundedCornerShape(12.dp)) {
                    Row(Modifier.fillMaxWidth().padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.AttachFile, contentDescription = null, tint = Purple)
                        Spacer(Modifier.width(8.dp))
                        Column(Modifier.weight(1f)) {
                            Text(selectedName ?: "Selected evidence", color = Ink, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                            Text("Selected on this device · Not uploaded yet", color = Muted, fontSize = 11.sp)
                        }
                        TextButton(enabled = !uploading, onClick = { selected = null; selectedName = null; uploadStage = null }) { Text("Remove") }
                    }
                }
            }
            if (uploading) {
                LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
                Text(uploadStage ?: "Preparing your evidence…", color = Purple, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            }
            if (message != null) Text(message!!, color = if (messageWarning) Color(0xFF9B4B35) else Teal, fontSize = 12.sp)
            Divider()
            Text("Or add an evidence link", color = Ink, fontWeight = FontWeight.Bold)
            OutlinedTextField(value = evidenceLink, onValueChange = { evidenceLink = it }, enabled = !archivePending, modifier = Modifier.fillMaxWidth(), singleLine = true, label = { Text("HTTPS link") }, placeholder = { Text("https://…") })
            OutlinedTextField(value = linkLabel, onValueChange = { linkLabel = it }, enabled = !archivePending, modifier = Modifier.fillMaxWidth(), singleLine = true, label = { Text("Optional label") })
            Button(enabled = evidenceLink.startsWith("https://") && !savingLink && !archivePending, onClick = {
                savingLink = true
                message = null
                messageWarning = false
                val submittedLink = evidenceLink.trim()
                val submittedLabel = linkLabel.trim()
                scope.launch {
                    try {
                        ReportApi.addEvidenceLink(receipt.referenceCode, receipt.trackingCode, submittedLink, submittedLabel)
                        evidenceLink = ""
                        linkLabel = ""
                        if (localReportId == null) {
                            messageWarning = true
                            message = "Evidence link submitted for moderator review, but the report is not saved locally."
                        } else {
                            try {
                                LocalReportStore.addEvidenceLink(context, localReportId, submittedLink, submittedLabel)
                                message = "Evidence link submitted and saved encrypted on this phone."
                            } catch (e: CancellationException) {
                                throw e
                            } catch (e: Exception) {
                                messageWarning = true
                                message = "Evidence link was submitted online, but its encrypted local copy could not be saved: ${e.message ?: "storage unavailable"}."
                            }
                        }
                    } catch (e: CancellationException) {
                        throw e
                    } catch (e: Exception) { messageWarning = true; message = e.message ?: "Could not save evidence link." }
                    finally { savingLink = false }
                }
            }, modifier = Modifier.fillMaxWidth()) { Text(if (savingLink) "Saving link…" else "Submit evidence link") }
            Button(
                enabled = selected != null && !uploading && !archivePending,
                onClick = {
                    val uri = selected ?: return@Button
                    uploading = true
                    uploadStage = "Preparing file securely…"
                    message = null
                    messageWarning = false
                    scope.launch {
                        try {
                            val result = ReportApi.uploadEvidence(context, receipt.referenceCode, receipt.trackingCode, uri, localReportId) { stage ->
                                scope.launch { uploadStage = stage }
                            }
                            if (result.localCopySaved) {
                                message = "Upload complete. ${result.fileName} was sent securely and an encrypted copy was saved on this phone."
                            } else {
                                messageWarning = true
                                message = "Your evidence was uploaded for moderator review, but this phone could not save an encrypted backup: ${result.localCopyError ?: "phone storage unavailable"}"
                            }
                            selected = null
                            selectedName = null
                            uploadStage = "Upload complete"
                        } catch (e: CancellationException) {
                            throw e
                        } catch (e: Exception) {
                            messageWarning = true
                            message = "Upload not completed: ${e.message ?: "Please check your connection and try again."} Your selected file is still here so you can retry."
                            uploadStage = null
                        } finally { uploading = false }
                    }
                },
                modifier = Modifier.fillMaxWidth()
            ) {
                if (uploading) CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp, color = Color.White)
                else Text(if (selected == null) "Choose a file first" else "Upload selected evidence")
            }
        }
    }
}

@Composable
private fun TrackScreen(modifier: Modifier = Modifier) {
    val scope = rememberCoroutineScope()
    var reference by remember { mutableStateOf("") }
    var code by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var result by remember { mutableStateOf<TrackingResult?>(null) }
    var messages by remember { mutableStateOf<List<Pair<String,String>>>(emptyList()) }
    var draftMessage by remember { mutableStateOf("") }
    var messagingBusy by remember { mutableStateOf(false) }

    Column(modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Text("Track a report", color = Ink, fontSize = 26.sp, fontWeight = FontWeight.Bold)
        Text("Use the details you received after submitting your report. Both are needed to protect your privacy.", color = Muted)
        Surface(color = Color(0xFFE9F6F2), shape = RoundedCornerShape(12.dp)) { Row(Modifier.fillMaxWidth().padding(12.dp), verticalAlignment = Alignment.Top) { Icon(Icons.Default.Lock, contentDescription = null, tint = Teal, modifier = Modifier.size(17.dp)); Spacer(Modifier.width(8.dp)); Text("Your private tracking code works like a password. Do not share it with anyone.", color = Teal, fontSize = 12.sp, lineHeight = 17.sp) } }
        OutlinedTextField(
            value = reference,
            onValueChange = { reference = it.uppercase(); result = null },
            modifier = Modifier.fillMaxWidth(),
            singleLine = true,
            label = { Text("Report reference number") },
            placeholder = { Text("PBP-1234567890ABCDEF") }
        )
        OutlinedTextField(
            value = code,
            onValueChange = { code = it.lowercase(); result = null },
            modifier = Modifier.fillMaxWidth(),
            singleLine = true,
            label = { Text("Private tracking code") },
            supportingText = { Text("Enter the private code shown once after you submitted the report. Treat it like a password.") }
        )
        if (error != null) Text(error!!, color = Color(0xFFB3261E), fontSize = 13.sp)
        Button(
            onClick = {
                loading = true
                error = null
                scope.launch {
                    try {
                        result = ReportApi.track(reference.trim(), code.trim())
                        messages = ReportApi.messages(reference.trim(), code.trim())
                    } catch (e: Exception) {
                        error = e.message ?: "Could not find that report."
                    } finally {
                        loading = false
                    }
                }
            },
            enabled = !loading && reference.isNotBlank() && code.isNotBlank(),
            modifier = Modifier.fillMaxWidth().height(52.dp)
        ) {
            if (loading) CircularProgressIndicator(modifier = Modifier.size(20.dp), color = Color.White)
            else Text("Check report status")
        }
        result?.let { report ->
            Card(colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(16.dp)) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(9.dp)) {
                    Text(report.referenceCode, color = Ink, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                    Text("Status: " + report.status.replace('_', ' ').replaceFirstChar { it.uppercase() }, color = Teal, fontWeight = FontWeight.Bold)
                    if (report.submittedAt.isNotBlank()) Text("Submitted: ${report.submittedAt}", color = Muted, fontSize = 12.sp)
                    if (report.updates.isEmpty()) Text("There are no public updates yet.", color = Muted, fontSize = 13.sp)
                    report.updates.forEach { Text("• $it", color = Ink, fontSize = 13.sp) }
                }
            }
        }
            if (result != null) {
                Text("Private conversation", color = Ink, fontWeight = FontWeight.Bold, fontSize = 17.sp)
                Text("Messages are visible only to you and authorised moderators.", color = Muted, fontSize = 12.sp)
                messages.forEach { (sender, message) ->
                    Card(colors = CardDefaults.cardColors(containerColor = if (sender == "reporter") Color(0xFFEEECFF) else Color(0xFFF0F2F7))) {
                        Column(Modifier.fillMaxWidth().padding(12.dp)) {
                            Text(if (sender == "reporter") "You" else "Moderation team", color = Muted, fontSize = 11.sp)
                            Text(message, color = Ink)
                        }
                    }
                }
                OutlinedTextField(value = draftMessage, onValueChange = { draftMessage = it }, modifier = Modifier.fillMaxWidth(), minLines = 2, label = { Text("Send a private message") })
                Button(enabled = draftMessage.isNotBlank() && !messagingBusy, onClick = {
                    messagingBusy = true
                    scope.launch {
                        try {
                            ReportApi.sendMessage(reference.trim(), code.trim(), draftMessage.trim())
                            draftMessage = ""
                            messages = ReportApi.messages(reference.trim(), code.trim())
                        } catch (e: Exception) { error = e.message ?: "Could not send message." }
                        finally { messagingBusy = false }
                    }
                }, modifier = Modifier.fillMaxWidth()) { Text(if (messagingBusy) "Sending…" else "Send message") }
            }
    }
}

@Composable
private fun SavedReportsScreen(modifier: Modifier = Modifier, onBack: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var reports by remember { mutableStateOf<List<SavedReport>>(emptyList()) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var deleteTarget by remember { mutableStateOf<SavedReport?>(null) }
    var deleting by remember { mutableStateOf(false) }

    suspend fun reload() {
        loading = true
        error = null
        try {
            reports = LocalReportStore.list(context)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            error = e.message ?: "Could not read the saved reports on this phone."
        } finally {
            loading = false
        }
    }

    LaunchedEffect(Unit) { reload() }

    Column(
        modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            IconButton(onClick = onBack) { Icon(Icons.Default.ArrowBack, contentDescription = "Back to home") }
            Text("Saved reports", color = Ink, fontSize = 25.sp, fontWeight = FontWeight.Bold)
            Spacer(Modifier.weight(1f))
            IconButton(onClick = { scope.launch { reload() } }, enabled = !loading) {
                Icon(Icons.Default.Refresh, contentDescription = "Refresh saved reports")
            }
        }
        Card(colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(16.dp)) {
            Column(Modifier.padding(15.dp), verticalArrangement = Arrangement.spacedBy(7.dp)) {
                Text("Private storage on this phone", color = Ink, fontWeight = FontWeight.Bold)
                Text(
                    "Submitted report details, tracking codes, evidence files and evidence links are encrypted in app-private storage using Android Keystore keys. Copies remain until you delete them here or uninstall the app; app backup is disabled. Keep your phone locked, since anyone who can open the app can view these saved reports. New moderation updates and private messages are not copied automatically.",
                    color = Muted, fontSize = 12.sp, lineHeight = 18.sp
                )
            }
        }
        if (error != null) Text(error!!, color = Color(0xFFB3261E), fontSize = 13.sp)
        if (loading) {
            CircularProgressIndicator(modifier = Modifier.size(24.dp))
        } else if (reports.isEmpty() && error == null) {
            Text("No reports have been saved on this phone yet.", color = Muted)
        } else if (reports.isNotEmpty()) {
            reports.forEach { report ->
                Card(colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(16.dp)) {
                    Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(report.category, color = Ink, fontWeight = FontWeight.Bold, fontSize = 17.sp)
                        Text("Area: ${report.area.replace('_', ' ').replaceFirstChar { it.uppercase() }}", color = Muted, fontSize = 12.sp)
                        if (report.submittedAt.isNotBlank()) Text("Submitted: ${report.submittedAt}", color = Muted, fontSize = 12.sp)
                        Divider()
                        Text("Reference code", color = Muted, fontSize = 12.sp)
                        Text(report.referenceCode, color = Ink, fontWeight = FontWeight.Bold)
                        Text("Private tracking code", color = Muted, fontSize = 12.sp)
                        Text(report.trackingCode, color = Ink, fontWeight = FontWeight.Bold)
                        Divider()
                        Text("Submitted report", color = Ink, fontWeight = FontWeight.SemiBold)
                        Text(report.description, color = Ink, fontSize = 14.sp, lineHeight = 20.sp)
                        Text("Urgency: ${report.urgency.replace('_', ' ').replaceFirstChar { it.uppercase() }}", color = Muted, fontSize = 12.sp)
                        if (report.warning.isNotBlank()) Text("Submission note: ${report.warning}", color = Color(0xFF9B4B35), fontSize = 12.sp)
                        if (report.evidenceFiles.isNotEmpty()) {
                            Divider()
                            Text("Encrypted evidence copies", color = Ink, fontWeight = FontWeight.SemiBold)
                            report.evidenceFiles.forEach { file ->
                                Text("• ${file.fileName} — ${formatByteCount(file.byteSize)}", color = Muted, fontSize = 12.sp)
                            }
                        }
                        if (report.evidenceLinks.isNotEmpty()) {
                            Divider()
                            Text("Evidence links", color = Ink, fontWeight = FontWeight.SemiBold)
                            report.evidenceLinks.forEach { link ->
                                Text(if (link.label.isBlank()) link.url else "${link.label}: ${link.url}", color = Muted, fontSize = 12.sp)
                            }
                        }
                        OutlinedButton(onClick = { deleteTarget = report }, modifier = Modifier.fillMaxWidth()) {
                            Icon(Icons.Default.DeleteOutline, contentDescription = null)
                            Spacer(Modifier.width(7.dp))
                            Text("Delete local copy")
                        }
                    }
                }
            }
        }
    }

    deleteTarget?.let { target ->
        AlertDialog(
            onDismissRequest = { if (!deleting) deleteTarget = null },
            title = { Text("Delete saved report?") },
            text = { Text("This removes the report and evidence files from this app and deletes that report’s encryption key. The copy already submitted online is not affected.") },
            confirmButton = {
                TextButton(enabled = !deleting, onClick = {
                    deleting = true
                    scope.launch {
                        try {
                            LocalReportStore.delete(context, target.id)
                            reports = reports.filterNot { it.id == target.id }
                        } catch (e: CancellationException) {
                            throw e
                        } catch (e: Exception) {
                            error = e.message ?: "Could not delete the local copy."
                        } finally {
                            deleting = false
                            deleteTarget = null
                        }
                    }
                }) { Text(if (deleting) "Deleting…" else "Delete from phone") }
            },
            dismissButton = {
                TextButton(enabled = !deleting, onClick = { deleteTarget = null }) { Text("Cancel") }
            }
        )
    }
}

private fun formatByteCount(bytes: Long): String = when {
    bytes < 1024L -> "$bytes B"
    bytes < 1024L * 1024L -> "%.1f KB".format(bytes / 1024.0)
    else -> "%.1f MB".format(bytes / (1024.0 * 1024.0))
}

@Composable
private fun LearnScreen(modifier: Modifier = Modifier) {
    Column(
        modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text("Learn and stay safe", color = Ink, fontSize = 26.sp, fontWeight = FontWeight.Bold)
        Text("Practical steps for safer school and online spaces.", color = Muted, fontSize = 14.sp)
        GuidanceCard("Recognise harmful behaviour", "Bullying can be repeated behaviour intended to hurt, intimidate or exclude someone. Online abuse can include threats, impersonation, sharing private information, blackmail or repeated unwanted messages. You do not have to decide which label fits before asking for help.", Icons.Default.Shield)
        GuidanceCard("Pause before sharing", "Before posting or forwarding, ask whether the content is true, necessary and respectful. Do not share private messages, personal details or humiliating content without permission. A deleted post may already have been copied or screenshotted.", Icons.Default.PhoneAndroid)
        GuidanceCard("Preserve evidence safely", "Keep relevant screenshots, dates, usernames, links and context. Do not edit the original evidence. Store it somewhere private and share it only with a trusted person or authorised moderation team. Never forward intimate images or sexual content involving a child.", Icons.Default.Info)
        GuidanceCard("Protect your accounts", "Use a strong, unique password and enable two-step verification where available. Review who can see your posts, tag you or message you. Block and report abusive accounts when it is safe to do so.", Icons.Default.Lock)
        GuidanceCard("You are not to blame", "Being targeted is not your fault. Consider speaking with a trusted adult, teacher, counsellor or safeguarding lead. If you feel unsafe, prioritise getting to a safe place over collecting more evidence.", Icons.Default.Message)
    }
}

@Composable
private fun HelpScreen(modifier: Modifier = Modifier) {
    Column(
        modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text("Help and support", color = Ink, fontSize = 26.sp, fontWeight = FontWeight.Bold)
        Text("You can ask for help without creating an account. Share only what is necessary.", color = Muted, fontSize = 14.sp)
        Surface(color = Color(0xFFFFF2E9), shape = RoundedCornerShape(16.dp)) {
            Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(7.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Default.Warning, contentDescription = null, tint = Color(0xFF9B4B35))
                    Spacer(Modifier.width(8.dp))
                    Text("Immediate danger", color = Color(0xFF9B4B35), fontWeight = FontWeight.Bold, fontSize = 16.sp)
                }
                Text("This app is not an emergency service and is not monitored as a live emergency line. If someone is in immediate danger, move to a safer place if possible and contact local emergency services or a trusted adult now. Do not wait for an app response.", color = Ink, fontSize = 13.sp, lineHeight = 19.sp)
            }
        }
        GuidanceCard("How reporting works", "Choose At school or On social media, select the closest category and describe what happened. You can submit anonymously. Save both the report reference number and private tracking code shown after submission.", Icons.Default.Info)
        GuidanceCard("How to track a report", "Open Track and enter both details exactly as shown on your receipt. The private tracking code protects access to updates and private messages. Do not send it to anyone claiming they can recover it for you.", Icons.Default.Lock)
        GuidanceCard("Talk to someone you trust", "You may also speak with a parent or guardian, teacher, school counsellor, safeguarding lead or another trusted adult. If the situation involves threats, coercion or blackmail, ask for help rather than responding or negotiating alone.", Icons.Default.Message)
        GuidanceCard("Evidence and privacy", "Share only relevant evidence. Avoid adding your full name, home address, phone number or passwords unless absolutely necessary. Do not upload intimate images or child sexual exploitation material. The moderation team may need time to review reports.", Icons.Default.Shield)
        Text("For technical problems with submitting or tracking, check your internet connection and try again. If a file upload fails, keep the selected file and retry; do not repeatedly submit a new report for the same incident.", color = Muted, fontSize = 12.sp, lineHeight = 18.sp)
    }
}

@Composable
private fun GuidanceCard(
    title: String,
    body: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector
) {
    Card(
        colors = CardDefaults.cardColors(containerColor = Color.White),
        shape = RoundedCornerShape(16.dp)
    ) {
        Row(Modifier.fillMaxWidth().padding(15.dp), verticalAlignment = Alignment.Top) {
            Box(
                Modifier.size(38.dp).background(Color(0xFFEEECFF), RoundedCornerShape(12.dp)),
                contentAlignment = Alignment.Center
            ) {
                Icon(icon, contentDescription = null, tint = Purple)
            }
            Spacer(Modifier.width(12.dp))
            Column(verticalArrangement = Arrangement.spacedBy(5.dp)) {
                Text(title, color = Ink, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                Text(body, color = Muted, fontSize = 13.sp, lineHeight = 19.sp)
            }
        }
    }
}
