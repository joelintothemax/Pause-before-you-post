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
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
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

private enum class Screen { HOME, REPORT, TRACK, LEARN, HELP }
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
                            label = { Text(label, fontSize = 10.sp) }
                        )
                    }
                }
            }
        ) { padding ->
            when (screen) {
                Screen.HOME -> HomeScreen(
                    modifier = Modifier.padding(padding),
                    onReport = { area -> reportArea = area; screen = Screen.REPORT },
                    onTrack = { screen = Screen.TRACK }
                )
                Screen.REPORT -> ReportScreen(
                    modifier = Modifier.padding(padding),
                    initialArea = reportArea
                )
                Screen.TRACK -> TrackScreen(Modifier.padding(padding))
                Screen.LEARN -> InfoScreen(
                    Modifier.padding(padding),
                    "Learn and stay safe",
                    "Practical guidance on cyberbullying, harassment, digital footprints, responsible posting and how to preserve evidence safely will appear here."
                )
                Screen.HELP -> InfoScreen(
                    Modifier.padding(padding),
                    "Help and urgent support",
                    "If you are in immediate danger, contact appropriate local emergency services or a trusted adult. This app is not an emergency response service and does not automatically contact emergency services."
                )
            }
        }
    }
}

@Composable
private fun HomeScreen(
    modifier: Modifier = Modifier,
    onReport: (ReportArea) -> Unit,
    onTrack: () -> Unit
) {
    Column(
        modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(18.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier.size(44.dp).background(Purple, RoundedCornerShape(14.dp)),
                contentAlignment = Alignment.Center
            ) { Icon(Icons.Default.RecordVoiceOver, null, tint = Color.White) }
            Spacer(Modifier.width(12.dp))
            Column {
                Text("PAUSE BEFORE YOU POST", color = Ink, fontWeight = FontWeight.ExtraBold, fontSize = 14.sp)
                Text("Speak up. Stay safe.", color = Muted, fontSize = 12.sp)
            }
        }
        Column(
            Modifier.fillMaxWidth().background(Ink, RoundedCornerShape(26.dp)).padding(22.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text("Your voice matters.", color = Color.White, fontSize = 29.sp, fontWeight = FontWeight.Bold)
            Text(
                "A safer space to report bullying, harassment and harmful behaviour.",
                color = Color(0xFFD9DFEA), fontSize = 15.sp, lineHeight = 22.sp
            )
            Surface(color = Color(0xFF34445F), shape = RoundedCornerShape(50)) {
                Text("ANONYMOUS REPORTING", Modifier.padding(horizontal = 12.dp, vertical = 7.dp),
                    color = Color.White, fontSize = 10.sp, fontWeight = FontWeight.Bold)
            }
        }
        Text("What would you like to report?", color = Ink, fontSize = 19.sp, fontWeight = FontWeight.Bold)
        ReportChoice(
            "Something at school", "Bullying, harassment, threats or misconduct",
            Icons.Default.School, Purple
        ) { onReport(ReportArea.SCHOOL) }
        ReportChoice(
            "Something on social media", "Cyberbullying, impersonation, blackmail or abuse",
            Icons.Default.PhoneAndroid, Teal
        ) { onReport(ReportArea.SOCIAL) }
        OutlinedButton(onClick = onTrack, modifier = Modifier.fillMaxWidth().height(52.dp)) {
            Icon(Icons.Default.Search, null)
            Spacer(Modifier.width(8.dp))
            Text("Track an existing report")
        }
        Text(
            "No account is needed. Your tracking code is private: keep it safe.",
            color = Muted, fontSize = 12.sp, lineHeight = 18.sp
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
    val scope = rememberCoroutineScope()
    var area by remember(initialArea) { mutableStateOf(initialArea) }
    var categories by remember { mutableStateOf<List<ReportCategory>>(emptyList()) }
    var selectedCategory by remember { mutableStateOf<ReportCategory?>(null) }
    var description by remember { mutableStateOf("") }
    var loadingCategories by remember { mutableStateOf(true) }
    var submitting by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var receipt by remember { mutableStateOf<SubmissionReceipt?>(null) }

    var categoriesLoaded by remember { mutableStateOf(false) }

    suspend fun loadCategories() {
        loadingCategories = true
        error = null
        try {
            categories = ReportApi.categories()
            categoriesLoaded = true
        } catch (e: Exception) {
            categories = emptyList()
            selectedCategory = null
            categoriesLoaded = false
            error = e.message ?: "Could not load report categories. Check your connection and retry."
        } finally {
            loadingCategories = false
        }
    }

    LaunchedEffect(Unit) {
        loadCategories()
    }

    val areaKey = if (area == ReportArea.SCHOOL) "school" else "social_media"
    val visibleCategories = categories.filter { it.area == areaKey }

    Column(modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp), verticalArrangement = Arrangement.spacedBy(15.dp)) {
        Text("Make a report", color = Ink, fontSize = 26.sp, fontWeight = FontWeight.Bold)
        Text("You can submit without creating an account.", color = Muted)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(selected = area == ReportArea.SCHOOL, onClick = { area = ReportArea.SCHOOL; selectedCategory = null; receipt = null }, label = { Text("School") })
            FilterChip(selected = area == ReportArea.SOCIAL, onClick = { area = ReportArea.SOCIAL; selectedCategory = null; receipt = null }, label = { Text("Social media") })
        }
        Text("What happened?", color = Ink, fontWeight = FontWeight.Bold)
        if (loadingCategories) {
            CircularProgressIndicator(modifier = Modifier.size(24.dp))
            Text("Loading report categories…", color = Muted, fontSize = 12.sp)
        } else if (!categoriesLoaded) {
            Text("Report categories could not be loaded. Your report cannot be submitted until they load successfully.", color = Color(0xFFB3261E), fontSize = 13.sp)
            OutlinedButton(
                onClick = { scope.launch { loadCategories() } },
                modifier = Modifier.fillMaxWidth()
            ) {
                Icon(Icons.Default.Refresh, contentDescription = null)
                Spacer(Modifier.width(8.dp))
                Text("Retry loading categories")
            }
        } else {
            visibleCategories.forEach { item ->
                FilterChip(
                    selected = selectedCategory?.id == item.id,
                    onClick = { selectedCategory = item; error = null },
                    label = { Text(item.label) }
                )
            }
            if (visibleCategories.isEmpty()) Text("No categories are available for this report type right now.", color = Muted)
        }
        Text("Describe the incident", color = Ink, fontWeight = FontWeight.Bold)
        OutlinedTextField(
            value = description,
            onValueChange = { description = it; receipt = null },
            modifier = Modifier.fillMaxWidth(),
            minLines = 5,
            placeholder = { Text("Tell us what happened. Avoid including your name or contact details if you want to remain anonymous.") }
        )
        Text("Please provide at least 20 characters. Do not include identifying details unless they are necessary to explain the incident.", color = Muted, fontSize = 12.sp)
        if (error != null) Text(error!!, color = Color(0xFFB3261E), fontSize = 13.sp)
        if (receipt != null) {
            Card(colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(16.dp)) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(9.dp)) {
                    Text("Report submitted", color = Teal, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                    Text("Reference code", color = Muted, fontSize = 12.sp)
                    Text(receipt!!.referenceCode, color = Ink, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                    Text("Private tracking code — save this now", color = Muted, fontSize = 12.sp)
                    Text(receipt!!.trackingCode, color = Ink, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                    Text(receipt!!.warning, color = Color(0xFF9B4B35), fontSize = 12.sp)
                }
            }
        }
        if (receipt != null) EvidenceUploadPanel(receipt!!)

        Button(
            onClick = {
                val chosen = selectedCategory ?: return@Button
                submitting = true
                error = null
                scope.launch {
                    try {
                        receipt = ReportApi.submit(areaKey, chosen.id, description.trim())
                        description = ""
                        selectedCategory = null
                    } catch (e: Exception) {
                        error = e.message ?: "Could not submit the report."
                    } finally {
                        submitting = false
                    }
                }
            },
            enabled = canSubmitReport(categoriesLoaded, loadingCategories, submitting, selectedCategory != null, description.trim().length),
            modifier = Modifier.fillMaxWidth().height(54.dp),
            shape = RoundedCornerShape(15.dp)
        ) {
            if (submitting) CircularProgressIndicator(modifier = Modifier.size(20.dp), strokeWidth = 2.dp, color = Color.White)
            else Text("Submit anonymous report")
        }
        Text("For immediate danger, contact emergency services or a trusted person. This app is not an emergency response service.", color = Muted, fontSize = 12.sp)
    }
}


@Composable
private fun EvidenceUploadPanel(receipt: SubmissionReceipt) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var selected by remember { mutableStateOf<android.net.Uri?>(null) }
    var uploading by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf<String?>(null) }
    var evidenceLink by remember { mutableStateOf("") }
    var linkLabel by remember { mutableStateOf("") }
    var savingLink by remember { mutableStateOf(false) }
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        selected = uri
        message = if (uri != null) "File selected. Tap upload to attach it to this report." else null
    }
    Card(colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(16.dp)) {
        Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text("Attach evidence", color = Ink, fontWeight = FontWeight.Bold, fontSize = 17.sp)
            Text("Photos, screenshots, videos or PDF files. Maximum 100 MB per file. Do not upload intimate images or child sexual exploitation material.", color = Muted, fontSize = 12.sp)
            OutlinedButton(onClick = { picker.launch(arrayOf("image/jpeg","image/png","image/webp","video/mp4","video/quicktime","application/pdf")) }, modifier = Modifier.fillMaxWidth()) {
                Text(if (selected == null) "Choose evidence file" else "Choose a different file")
            }
            if (message != null) Text(message!!, color = Teal, fontSize = 12.sp)
            Divider()
            Text("Or add an evidence link", color = Ink, fontWeight = FontWeight.Bold)
            OutlinedTextField(value = evidenceLink, onValueChange = { evidenceLink = it }, modifier = Modifier.fillMaxWidth(), singleLine = true, label = { Text("HTTPS link") }, placeholder = { Text("https://…") })
            OutlinedTextField(value = linkLabel, onValueChange = { linkLabel = it }, modifier = Modifier.fillMaxWidth(), singleLine = true, label = { Text("Optional label") })
            Button(enabled = evidenceLink.startsWith("https://") && !savingLink, onClick = {
                savingLink = true
                message = null
                scope.launch {
                    try {
                        ReportApi.addEvidenceLink(receipt.referenceCode, receipt.trackingCode, evidenceLink, linkLabel)
                        evidenceLink = ""
                        linkLabel = ""
                        message = "Evidence link submitted for moderator review."
                    } catch (e: Exception) { message = e.message ?: "Could not save evidence link." }
                    finally { savingLink = false }
                }
            }, modifier = Modifier.fillMaxWidth()) { Text(if (savingLink) "Saving link…" else "Submit evidence link") }
            Button(
                enabled = selected != null && !uploading,
                onClick = {
                    val uri = selected ?: return@Button
                    uploading = true
                    message = null
                    scope.launch {
                        try {
                            val name = ReportApi.uploadEvidence(context, receipt.referenceCode, receipt.trackingCode, uri)
                            message = "Uploaded securely: $name"
                            selected = null
                        } catch (e: Exception) {
                            message = e.message ?: "Evidence upload failed."
                        } finally { uploading = false }
                    }
                },
                modifier = Modifier.fillMaxWidth()
            ) {
                if (uploading) CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp, color = Color.White)
                else Text("Upload evidence")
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
        Text("Enter the reference and private tracking code shown when you submitted your report.", color = Muted)
        OutlinedTextField(
            value = reference,
            onValueChange = { reference = it.uppercase(); result = null },
            modifier = Modifier.fillMaxWidth(),
            singleLine = true,
            label = { Text("Report reference") },
            placeholder = { Text("PBP-1234567890ABCDEF") }
        )
        OutlinedTextField(
            value = code,
            onValueChange = { code = it.lowercase(); result = null },
            modifier = Modifier.fillMaxWidth(),
            singleLine = true,
            label = { Text("Private tracking code") }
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
private fun InfoScreen(modifier: Modifier, title: String, body: String) {
    Column(modifier.fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Text(title, color = Ink, fontSize = 26.sp, fontWeight = FontWeight.Bold)
        Text(body, color = Muted, fontSize = 15.sp, lineHeight = 23.sp)
    }
}
