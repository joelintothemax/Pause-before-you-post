package com.pausebeforeyoupost.app

import android.os.Bundle
import androidx.activity.ComponentActivity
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
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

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
                Screen.TRACK -> InfoScreen(
                    Modifier.padding(padding),
                    "Track a report",
                    "Use the report reference and private tracking code you received after submitting. Tracking will be connected when the secure backend is configured."
                )
                Screen.LEARN -> InfoScreen(
                    Modifier.padding(padding),
                    "Learn and stay safe",
                    "Practical guidance on cyberbullying, harassment, digital footprints, responsible posting and how to preserve evidence safely will appear here."
                )
                Screen.HELP -> InfoScreen(
                    Modifier.padding(padding),
                    "Help and urgent support",
                    "If you are in immediate danger, contact appropriate local emergency services or a trusted adult. Submitting a report here does not automatically contact emergency services."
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
            Modifier.fillMaxWidth()
                .background(Ink, RoundedCornerShape(26.dp))
                .padding(22.dp),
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
            title = "Something at school",
            subtitle = "Bullying, harassment, threats or misconduct",
            icon = Icons.Default.School,
            tint = Purple,
            onClick = { onReport(ReportArea.SCHOOL) }
        )
        ReportChoice(
            title = "Something on social media",
            subtitle = "Cyberbullying, impersonation, blackmail or abuse",
            icon = Icons.Default.PhoneAndroid,
            tint = Teal,
            onClick = { onReport(ReportArea.SOCIAL) }
        )
        OutlinedButton(onClick = onTrack, modifier = Modifier.fillMaxWidth().height(52.dp)) {
            Icon(Icons.Default.Search, null)
            Spacer(Modifier.width(8.dp))
            Text("Track an existing report")
        }
        Text(
            "You do not need to create an account. Read the privacy information before submitting.",
            color = Muted, fontSize = 12.sp, lineHeight = 18.sp
        )
    }
}

@Composable
private fun ReportChoice(
    title: String, subtitle: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    tint: Color, onClick: () -> Unit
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
    var area by remember(initialArea) { mutableStateOf(initialArea) }
    var category by remember { mutableStateOf("") }
    var description by remember { mutableStateOf("") }
    val schoolCategories = listOf("Bullying", "Harassment", "Threats or violence", "Discrimination", "Misconduct", "Other")
    val socialCategories = listOf("Cyberbullying", "Online harassment", "Impersonation", "Blackmail or threats", "Scams", "Non-consensual image sharing", "Other")

    Column(modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp), verticalArrangement = Arrangement.spacedBy(15.dp)) {
        Text("Make a report", color = Ink, fontSize = 26.sp, fontWeight = FontWeight.Bold)
        Text("You can submit without creating an account.", color = Muted)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(selected = area == ReportArea.SCHOOL, onClick = { area = ReportArea.SCHOOL; category = "" }, label = { Text("School") })
            FilterChip(selected = area == ReportArea.SOCIAL, onClick = { area = ReportArea.SOCIAL; category = "" }, label = { Text("Social media") })
        }
        Text("What happened?", color = Ink, fontWeight = FontWeight.Bold)
        (if (area == ReportArea.SCHOOL) schoolCategories else socialCategories).forEach {
            FilterChip(selected = category == it, onClick = { category = it }, label = { Text(it) })
        }
        Text("Describe the incident", color = Ink, fontWeight = FontWeight.Bold)
        OutlinedTextField(
            value = description,
            onValueChange = { description = it },
            modifier = Modifier.fillMaxWidth(),
            minLines = 5,
            placeholder = { Text("Tell us what happened. Avoid including your own name or contact details if you want to remain anonymous.") }
        )
        Card(colors = CardDefaults.cardColors(containerColor = Color.White), shape = RoundedCornerShape(16.dp)) {
            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Evidence (optional)", color = Ink, fontWeight = FontWeight.Bold)
                Text("Photos, screenshots, videos and links will be supported. Secure upload is not enabled in this preview.", color = Muted, fontSize = 12.sp)
                OutlinedButton(onClick = { }, enabled = false, modifier = Modifier.fillMaxWidth()) {
                    Icon(Icons.Default.AttachFile, null)
                    Spacer(Modifier.width(8.dp))
                    Text("Add evidence — coming next")
                }
            }
        }
        Button(
            onClick = { },
            enabled = false,
            modifier = Modifier.fillMaxWidth().height(54.dp),
            shape = RoundedCornerShape(15.dp)
        ) { Text("Submit report — backend setup pending") }
        Text("Do not use this preview for real or urgent reports. Report submission is not connected yet.", color = Color(0xFF9B4B35), fontSize = 12.sp)
    }
}

@Composable
private fun InfoScreen(modifier: Modifier, title: String, body: String) {
    Column(modifier.fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Text(title, color = Ink, fontSize = 26.sp, fontWeight = FontWeight.Bold)
        Text(body, color = Muted, fontSize = 15.sp, lineHeight = 23.sp)
    }
}
