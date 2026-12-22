package com.devil.ruqaiya
import com.devil.ruqaiya.ui.AgentUiStep3
import com.devil.ruqaiya.ui.ChatUiStep2
import com.devil.ruqaiya.ui.HomeUiStep1

import android.Manifest
import android.content.Intent
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.CallEnd
import androidx.compose.material.icons.filled.Chat
import androidx.compose.material.icons.filled.CloseFullscreen
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.MicOff
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.devil.ruqaiya.agent.AgentManager
import com.devil.ruqaiya.data.AppDataSnapshot
import com.devil.ruqaiya.ui.AgentsScreen
import com.devil.ruqaiya.ui.DevilStudioChatUi
import com.devil.ruqaiya.ui.ChatScreen
import com.devil.ruqaiya.ui.CrescentMoonMark
import com.devil.ruqaiya.ui.HomeScreen
import com.devil.ruqaiya.ui.LoginScreen
import com.devil.ruqaiya.ui.RuqaiyaColors
import com.devil.ruqaiya.ui.RuqaiyaGlassCard
import com.devil.ruqaiya.ui.SettingsScreen
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private val RuqaiyaDarkColors = darkColorScheme(
    primary = RuqaiyaColors.Violet,
    secondary = RuqaiyaColors.Cyan,
    tertiary = RuqaiyaColors.RoseGold,
    background = RuqaiyaColors.Background,
    surface = RuqaiyaColors.CardGlass,
    onPrimary = Color.White,
    onSecondary = RuqaiyaColors.Background,
    onBackground = RuqaiyaColors.TextPrimary,
    onSurface = RuqaiyaColors.TextPrimary
)

class MainActivity : ComponentActivity() {
    private val agentManager: AgentManager by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // WakeWordService NEVER auto-starts from MainActivity.onCreate; only from Settings toggle.
        handleWakeIntent(intent)

        setContent {
            MaterialTheme(colorScheme = RuqaiyaDarkColors) {
                Surface(modifier = Modifier.fillMaxSize(), color = RuqaiyaColors.Background) {
                    RuqaiyaRoot(agentManager)
                }
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handleWakeIntent(intent)
    }

    private fun handleWakeIntent(intent: Intent?) {
        if (intent?.getBooleanExtra("WAKE_TRIGGERED", false) == true) {
            agentManager.voiceAgent.playWakeDing()
            agentManager.voiceAgent.speak("Haan Boss, bolo?")
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun RuqaiyaRoot(agentManager: AgentManager) {
    val context = LocalContext.current
    val snapshot by agentManager.appSnapshot.collectAsState()
    val pinUnlocked by agentManager.pinUnlocked.collectAsState()
    var currentTab by remember { mutableStateOf("home") }
    var selectedAgentId by remember { mutableIntStateOf(1) }
    var showCallSheet by remember { mutableStateOf(false) }

    val permsLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { }

    LaunchedEffect(Unit) {
        val perms = mutableListOf(
            Manifest.permission.RECORD_AUDIO,
            Manifest.permission.CAMERA,
            Manifest.permission.READ_CONTACTS,
            Manifest.permission.CALL_PHONE
        )
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            perms.add(Manifest.permission.POST_NOTIFICATIONS)
        }
        permsLauncher.launch(perms.toTypedArray())
    }

    if (snapshot.user == null) {
        LoginScreen(agentManager = agentManager, snapshot = snapshot)
        return
    }

    if (snapshot.owner.pinEnabled && !pinUnlocked) {
        PinLockScreen(agentManager = agentManager)
        return
    }

    Scaffold(
        containerColor = RuqaiyaColors.Background,
        bottomBar = {
            RuqaiyaFiveItemBottomBar(
                currentTab = currentTab,
                onSelect = { currentTab = it },
                onOpenOrbCall = { showCallSheet = true }
            )
        }
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(bottom = innerPadding.calculateBottomPadding().coerceAtMost(0.dp))
        ) {
            when (currentTab) {
                "home" -> HomeUiStep1(
                    agentManager = agentManager,
                    snapshot = snapshot,
                    onOpenSettings = { currentTab = "settings" },
                    onOpenChat = { currentTab = "chat" },
                    onOpenAgents = { id ->
                        selectedAgentId = id
                        currentTab = "agents"
                    },
                    onOpenMicSheet = { showCallSheet = true }
                )
                "chat" -> ChatUiStep2(
                    agentManager = agentManager,
                    snapshot = snapshot,
                    onOpenMicSheet = { showCallSheet = true },
                    onOpenHistory = { currentTab = "history" }
                )
                "devil_studio" -> DevilStudioChatUi(
                    agentManager = agentManager,
                    onBack = { currentTab = "agents" }
                )
                "history" -> HistoryScreen(
                    agentManager = agentManager,
                    snapshot = snapshot,
                    onBackToChat = { currentTab = "chat" }
                )
                "settings" -> SettingsScreen(
                    agentManager = agentManager,
                    snapshot = snapshot
                )
                "agents" -> AgentUiStep3(
                    agentManager = agentManager,
                    snapshot = snapshot,
                    initialAgentId = selectedAgentId,
                    onNavigateChat = { currentTab = "chat" },
                    onOpenDevilStudio = { currentTab = "devil_studio" }
                )
            }
        }
    }

    // VOICE CALL Bottom Sheet: 190dp blue-cyan-violet sweep gradient orb, "Listening..." pill, timer, transcript, Mute (outlined) / End (#DC2626) / Minimize
    if (showCallSheet) {
        val listening by agentManager.voiceAgent.isListening.collectAsState()
        val speaking by agentManager.voiceAgent.isSpeaking.collectAsState()
        val muted by agentManager.voiceAgent.isMuted.collectAsState()
        val partial by agentManager.voiceAgent.partialText.collectAsState()
        var statusNote by remember { mutableStateOf("Tap orb or speak Boss...") }
        var callSeconds by remember { mutableIntStateOf(0) }

        val pulse = rememberInfiniteTransition(label = "callOrb")
        val orbScale by pulse.animateFloat(
            initialValue = 1f,
            targetValue = if (listening || speaking) 1.07f else 1.02f,
            animationSpec = infiniteRepeatable(
                animation = tween(durationMillis = 700),
                repeatMode = RepeatMode.Reverse
            ),
            label = "callScale"
        )

        LaunchedEffect(showCallSheet) {
            callSeconds = 0
            agentManager.voiceAgent.startSingleTapListening(
                onFinalResult = { spoken ->
                    statusNote = "Heard: $spoken"
                    agentManager.sendChatOrCommand(spoken)
                },
                onStatusMessage = { msg ->
                    statusNote = msg
                    agentManager.announce(msg, speakToo = false)
                }
            )
            while (true) {
                delay(1000L)
                callSeconds++
            }
        }

        val timerText = "%02d:%02d".format(callSeconds / 60, callSeconds % 60)

        ModalBottomSheet(
            onDismissRequest = {
                agentManager.voiceAgent.stopLive()
                agentManager.voiceAgent.stopLive()
                            agentManager.voiceAgent.stopListening()
                showCallSheet = false
            },
            containerColor = RuqaiyaColors.Background
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 24.dp, vertical = 14.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                // Status Pill ("Listening..." / "Speaking..." / "Mic Muted")
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier
                        .clip(RoundedCornerShape(50))
                        .background(RuqaiyaColors.CardGlass)
                        .border(1.dp, RuqaiyaColors.VioletToRoseBrush, RoundedCornerShape(50))
                        .padding(horizontal = 16.dp, vertical = 6.dp)
                ) {
                    CrescentMoonMark(sizeDp = 16.dp)
                    Text(
                        text = when {
                            muted -> "Muted"
                            listening -> "Listening..."
                            speaking -> "Speaking..."
                            else -> "Voice Call Ready"
                        },
                        color = if (listening) RuqaiyaColors.Cyan else RuqaiyaColors.RoseGold,
                        fontWeight = FontWeight.Bold,
                        fontSize = 13.sp
                    )
                }

                // Live Call Timer
                Text(
                    text = timerText,
                    color = Color.White,
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Bold
                )

                // Big 190dp blue-cyan-violet sweep gradient orb
                Box(
                    modifier = Modifier
                        .scale(orbScale)
                        .size(190.dp)
                        .shadow(
                            elevation = 24.dp,
                            shape = CircleShape,
                            ambientColor = RuqaiyaColors.Cyan,
                            spotColor = RuqaiyaColors.Violet
                        )
                        .clip(CircleShape)
                        .background(
                            Brush.sweepGradient(
                                colors = listOf(
                                    Color(0xFF2563EB),
                                    RuqaiyaColors.Cyan,
                                    RuqaiyaColors.Violet,
                                    RuqaiyaColors.RoseGold,
                                    Color(0xFF2563EB)
                                )
                            )
                        )
                        .padding(8.dp)
                        .clip(CircleShape)
                        .background(
                            Brush.radialGradient(
                                colors = listOf(
                                    RuqaiyaColors.Cyan.copy(alpha = 0.55f),
                                    RuqaiyaColors.Violet.copy(alpha = 0.85f),
                                    Color(0xFF0E081C)
                                )
                            )
                        )
                        .border(
                            width = 2.dp,
                            brush = Brush.linearGradient(listOf(RuqaiyaColors.Cyan, RuqaiyaColors.RoseGold)),
                            shape = CircleShape
                        )
                        .clickable {
                            agentManager.voiceAgent.startSingleTapListening(
                                onFinalResult = { spoken ->
                                    statusNote = "Heard: $spoken"
                                    agentManager.sendChatOrCommand(spoken)
                                },
                                onStatusMessage = { msg ->
                                    statusNote = msg
                                    agentManager.announce(msg, speakToo = false)
                                }
                            )
                        },
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = if (muted) Icons.Default.MicOff else Icons.Default.Mic,
                        contentDescription = "Voice Call Orb",
                        tint = Color.White,
                        modifier = Modifier.size(64.dp)
                    )
                }

                // Live Transcript Glass Card (16dp radius, 1dp violet->rose border)
                RuqaiyaGlassCard(modifier = Modifier.fillMaxWidth()) {
                    Text(
                        text = partial.ifBlank { statusNote },
                        color = RuqaiyaColors.TextPrimary,
                        fontSize = 14.sp,
                        textAlign = TextAlign.Center,
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(14.dp)
                    )
                }

                // Buttons Row: Mute (outlined), End (#DC2626 red), Minimize
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceEvenly,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    OutlinedButton(
                        onClick = {
                            val nextMuted = !muted
                            agentManager.voiceAgent.setMuted(nextMuted)
                            if (!nextMuted) {
                                agentManager.voiceAgent.startSingleTapListening(
                                    onFinalResult = { spoken ->
                                        statusNote = "Heard: $spoken"
                                        agentManager.sendChatOrCommand(spoken)
                                    },
                                    onStatusMessage = { msg -> statusNote = msg }
                                )
                            }
                        },
                        shape = RoundedCornerShape(16.dp),
                        border = BorderStroke(1.dp, RuqaiyaColors.VioletToRoseBrush)
                    ) {
                        Icon(
                            imageVector = if (muted) Icons.Default.MicOff else Icons.Default.Mic,
                            contentDescription = "Mute",
                            tint = Color.White,
                            modifier = Modifier.size(18.dp)
                        )
                        Spacer(modifier = Modifier.size(6.dp))
                        Text(if (muted) "Unmute" else "Mute", color = Color.White, fontSize = 13.sp)
                    }

                    Button(
                        onClick = {
                            agentManager.voiceAgent.stopListening()
                            agentManager.voiceAgent.stopSpeaking()
                            showCallSheet = false
                        },
                        shape = RoundedCornerShape(16.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = RuqaiyaColors.Red)
                    ) {
                        Icon(Icons.Default.CallEnd, contentDescription = "End", tint = Color.White, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.size(6.dp))
                        Text("End", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                    }

                    OutlinedButton(
                        onClick = {
                            agentManager.voiceAgent.stopListening()
                            showCallSheet = false
                            if (android.provider.Settings.canDrawOverlays(context)) {
                                agentManager.setFloatingBubbleEnabled(true)
                            }
                        },
                        shape = RoundedCornerShape(16.dp),
                        border = BorderStroke(1.dp, RuqaiyaColors.Cyan.copy(alpha = 0.7f))
                    ) {
                        Icon(Icons.Default.CloseFullscreen, contentDescription = "Minimize", tint = RuqaiyaColors.Cyan, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.size(6.dp))
                        Text("Minimize", color = RuqaiyaColors.Cyan, fontSize = 13.sp)
                    }
                }

                Spacer(modifier = Modifier.height(10.dp))
            }
        }
    }
}

@Composable
private fun RuqaiyaFiveItemBottomBar(
    currentTab: String,
    onSelect: (String) -> Unit,
    onOpenOrbCall: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(RuqaiyaColors.CardGlass)
            .border(1.dp, RuqaiyaColors.VioletToRoseBrush, RoundedCornerShape(0.dp))
            .padding(horizontal = 8.dp, vertical = 8.dp),
        horizontalArrangement = Arrangement.SpaceAround,
        verticalAlignment = Alignment.CenterVertically
    ) {
        NavTabItem("Home", Icons.Default.Home, currentTab == "home") { onSelect("home") }
        NavTabItem("Chat", Icons.Default.Chat, currentTab == "chat" || currentTab == "history") { onSelect("chat") }

        // Center raised glowing orb -> Voice Call sheet
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            modifier = Modifier
                .offset(y = (-10).dp)
                .clickable(onClick = onOpenOrbCall)
        ) {
            Box(
                modifier = Modifier
                    .size(56.dp)
                    .shadow(14.dp, CircleShape, ambientColor = RuqaiyaColors.Violet, spotColor = RuqaiyaColors.Cyan)
                    .clip(CircleShape)
                    .background(
                        Brush.radialGradient(
                            listOf(RuqaiyaColors.Cyan, RuqaiyaColors.Violet, Color(0xFF1F123D))
                        )
                    )
                    .border(
                        width = 1.5.dp,
                        brush = RuqaiyaColors.VioletToRoseBrush,
                        shape = CircleShape
                    ),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Default.Mic,
                    contentDescription = "Voice Orb",
                    tint = Color.White,
                    modifier = Modifier.size(26.dp)
                )
            }
        }

        NavTabItem("Agents", Icons.Default.AutoAwesome, currentTab == "agents") { onSelect("agents") }
        NavTabItem("Settings", Icons.Default.Settings, currentTab == "settings") { onSelect("settings") }
    }
}

@Composable
private fun NavTabItem(
    label: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    selected: Boolean,
    onClick: () -> Unit
) {
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = Modifier
            .clickable(onClick = onClick)
            .padding(horizontal = 10.dp, vertical = 4.dp)
    ) {
        Icon(
            imageVector = icon,
            contentDescription = label,
            tint = if (selected) RuqaiyaColors.RoseGold else RuqaiyaColors.TextMuted,
            modifier = Modifier.size(22.dp)
        )
        Text(
            text = label,
            fontSize = 10.sp,
            color = if (selected) RuqaiyaColors.RoseGold else RuqaiyaColors.TextMuted,
            fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal
        )
    }
}

@Composable
private fun HistoryScreen(
    agentManager: AgentManager,
    snapshot: AppDataSnapshot,
    onBackToChat: () -> Unit
) {
    val messages by agentManager.chatMessages.collectAsState()
    val scope = rememberCoroutineScope()
    var search by remember { mutableStateOf("") }
    val filtered = messages.filter {
        search.isBlank() || it.content.contains(search, ignoreCase = true)
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(RuqaiyaColors.Background)
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = "Chat History (${snapshot.owner.name})",
                color = RuqaiyaColors.RoseGold,
                fontSize = 20.sp,
                fontWeight = FontWeight.Bold
            )
            TextButton(onClick = onBackToChat) {
                Text("Back to Chat", color = RuqaiyaColors.Cyan)
            }
        }
        OutlinedTextField(
            value = search,
            onValueChange = { search = it },
            placeholder = { Text("Search history...") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth()
        )
        LazyColumn(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            items(filtered.reversed(), key = { it.id }) { m ->
                RuqaiyaGlassCard {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = if (m.role == "user") "Boss" else snapshot.assistant.name,
                                color = RuqaiyaColors.RoseGold,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold
                            )
                            Text(m.content, color = Color.White, fontSize = 13.sp)
                        }
                        TextButton(onClick = {
                            scope.launch {
                                agentManager.db.chatDao().deleteById(m.id)
                                agentManager.announce("Deleted!", speakToo = false)
                            }
                        }) { Text("Delete", color = RuqaiyaColors.Red, fontSize = 11.sp) }
                    }
                }
            }
        }
        Spacer(modifier = Modifier.height(74.dp))
    }
}

@Composable
private fun PinLockScreen(agentManager: AgentManager) {
    var pin by remember { mutableStateOf("") }
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(RuqaiyaColors.Background)
            .padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Icon(Icons.Default.Lock, contentDescription = null, tint = RuqaiyaColors.RoseGold, modifier = Modifier.size(48.dp))
        Spacer(modifier = Modifier.height(12.dp))
        Text("Boss 4-Digit PIN Lock", color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.Bold)
        Spacer(modifier = Modifier.height(12.dp))
        OutlinedTextField(
            value = pin,
            onValueChange = {
                val clean = it.filter(Char::isDigit).take(4)
                pin = clean
                if (clean.length == 4) {
                    if (!agentManager.unlockWithPin(clean)) pin = ""
                }
            },
            label = { Text("Enter 4-digit PIN") },
            singleLine = true
        )
        Spacer(modifier = Modifier.height(12.dp))
        Button(
            onClick = { agentManager.unlockWithPin(pin) },
            colors = ButtonDefaults.buttonColors(containerColor = RuqaiyaColors.Violet)
        ) { Text("Unlock", color = Color.White) }
    }
}
