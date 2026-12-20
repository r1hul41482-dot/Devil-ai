package com.devil.ruqaiya.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.devil.ruqaiya.agent.AgentManager
import com.devil.ruqaiya.data.AppDataSnapshot
import com.devil.ruqaiya.service.RuqaiyaAccessibilityService

@Composable
fun SettingsScreen(
    agentManager: AgentManager,
    snapshot: AppDataSnapshot
) {
    val context = LocalContext.current
    val downloadState by agentManager.voiceAgent.modelDownloader.downloadState.collectAsState()
    val modelSummary = remember(downloadState.progressPercent, downloadState.isDownloading) {
        agentManager.voiceAgent.modelDownloader.getStatusSummary()
    }
    var geminiApiKeyInput by remember(snapshot.keys.geminiKey) { mutableStateOf(snapshot.keys.geminiKey) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(RuqaiyaColors.Background)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            CrescentMoonMark(sizeDp = 24.dp)
            Text(
                text = "Settings · Ruqaiya Pro V23",
                fontSize = 20.sp,
                fontWeight = FontWeight.Bold,
                color = RuqaiyaColors.RoseGold
            )
        }

        SettingsStep5BackupSection()
        SettingsStep4OwnerSection()
        // Direct Gemini API Key + Save card (quick access)
        RuqaiyaGlassCard(modifier = Modifier.fillMaxWidth()) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text(
                    text = "Gemini API Key",
                    color = RuqaiyaColors.RoseGold,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp
                )
                OutlinedTextField(
                    value = geminiApiKeyInput,
                    onValueChange = { geminiApiKeyInput = it },
                    placeholder = { Text("Paste Gemini API key (AIza...)", color = RuqaiyaColors.TextMuted) },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedContainerColor = RuqaiyaColors.Background,
                        unfocusedContainerColor = RuqaiyaColors.Background,
                        focusedBorderColor = RuqaiyaColors.RoseGold,
                        unfocusedBorderColor = RuqaiyaColors.Violet.copy(alpha = 0.6f),
                        focusedTextColor = Color.White,
                        unfocusedTextColor = Color.White
                    ),
                    modifier = Modifier.fillMaxWidth()
                )
                Button(
                    onClick = {
                        agentManager.saveKeys(snapshot.keys.copy(geminiKey = geminiApiKeyInput.trim()))
                    },
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = RuqaiyaColors.Violet),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Save Gemini API Key", color = Color.White, fontWeight = FontWeight.Bold)
                }
                Text("Live Voice Model (jeta connect hobe seta select koro)", color = RuqaiyaColors.Cyan, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                val liveModels = listOf("models/gemini-4-live", "models/gemini-3.8-live", "models/gemini-live-1", "models/gemini-3.1-flash-live-preview", "models/gemini-live-duplex-1")
                liveModels.forEach { m ->
                    val sel = snapshot.keys.liveModel == m
                    OutlinedButton(
                        onClick = { agentManager.saveKeys(snapshot.keys.copy(liveModel = m)) },
                        border = BorderStroke(1.dp, if (sel) RuqaiyaColors.RoseGold else RuqaiyaColors.Violet.copy(alpha = 0.6f)),
                        shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth()
                    ) { Text(if (sel) "✓ $m" else m, color = if (sel) RuqaiyaColors.RoseGold else Color.White, fontSize = 11.sp) }
                }
            }
        }

        // Voice Models (status + progress bar + Download/Extract) + Wake Word + Floating Bubble + Accessibility
        RuqaiyaGlassCard(modifier = Modifier.fillMaxWidth()) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text(
                    text = "Wake Word, Bubble, Voice Model & Accessibility",
                    color = RuqaiyaColors.RoseGold,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Wake Word (Hey Devil / Ruqaiya)", color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                        Text("Offline model only · Battery <20% auto OFF", color = RuqaiyaColors.TextMuted, fontSize = 11.sp)
                    }
                    Switch(
                        checked = snapshot.wakeWordServiceOn,
                        onCheckedChange = { agentManager.setWakeWordServiceEnabled(it) }
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Floating Bubble Over Apps", color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                        Text("Violet Idle / Red Listening / Cyan Thinking", color = RuqaiyaColors.TextMuted, fontSize = 11.sp)
                    }
                    Switch(
                        checked = snapshot.floatingBubbleOn,
                        onCheckedChange = { agentManager.setFloatingBubbleEnabled(it) }
                    )
                }

                Text(
                    text = "Voice Model: $modelSummary",
                    color = RuqaiyaColors.Cyan,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Medium
                )

                LinearProgressIndicator(
                    progress = {
                        if (downloadState.isDownloading) {
                            (downloadState.progressPercent / 100f).coerceIn(0f, 1f)
                        } else if (agentManager.voiceAgent.modelDownloader.isAnyModelReady()) {
                            1f
                        } else {
                            0f
                        }
                    },
                    modifier = Modifier.fillMaxWidth(),
                    color = RuqaiyaColors.Cyan,
                    trackColor = RuqaiyaColors.Background
                )

                if (downloadState.statusText.isNotBlank()) {
                    Text(
                        text = downloadState.statusText,
                        color = RuqaiyaColors.RoseGold,
                        fontSize = 11.sp
                    )
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(
                        enabled = !downloadState.isDownloading,
                        onClick = { agentManager.extractOrDownloadOfflineVoiceModel("bn") },
                        border = BorderStroke(1.dp, RuqaiyaColors.Cyan.copy(alpha = 0.7f)),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Text("BN Model", color = RuqaiyaColors.Cyan, fontSize = 11.sp)
                    }
                    OutlinedButton(
                        enabled = !downloadState.isDownloading,
                        onClick = { agentManager.extractOrDownloadOfflineVoiceModel("hi") },
                        border = BorderStroke(1.dp, RuqaiyaColors.Cyan.copy(alpha = 0.7f)),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Text("HI Model", color = RuqaiyaColors.Cyan, fontSize = 11.sp)
                    }
                    OutlinedButton(
                        enabled = !downloadState.isDownloading,
                        onClick = { agentManager.extractOrDownloadOfflineVoiceModel("en") },
                        border = BorderStroke(1.dp, RuqaiyaColors.VioletToRoseBrush),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Text("EN Model", color = RuqaiyaColors.RoseGold, fontSize = 11.sp)
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Ruqaiya Phone Control (Accessibility)", color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                        Text(
                            if (RuqaiyaAccessibilityService.isEnabled(context)) "Connected" else "OFF — Tap button to enable",
                            color = RuqaiyaColors.Cyan,
                            fontSize = 11.sp
                        )
                    }
                    OutlinedButton(
                        onClick = { RuqaiyaAccessibilityService.openAccessibilitySettings(context) },
                        border = BorderStroke(1.dp, RuqaiyaColors.VioletToRoseBrush),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Text("Accessibility", color = RuqaiyaColors.RoseGold, fontSize = 12.sp)
                    }
                }
            }
        }

        // OWNER CONTROL FULL HUB (Profile, Ruqaiya Config, Home UI, 30 Agents, Groq/Gemini Keys, Firebase Config, Data Backup)
        OwnerControlScreen(agentManager = agentManager, snapshot = snapshot)

        // Devil Brain 63% + Feeling Engine + Hacking Teacher
        RuqaiyaGlassCard(modifier = Modifier.fillMaxWidth()) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text(
                    text = "Devil Brain (${snapshot.devilBrainPowerPercent}%) · Feeling & Teacher",
                    color = RuqaiyaColors.Cyan,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Boss er Feeling Bujho", color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                        Text("Mood bujhe empathy diye reply korbe", color = RuqaiyaColors.TextMuted, fontSize = 11.sp)
                    }
                    Switch(
                        checked = snapshot.bossFeelingEnabled,
                        onCheckedChange = {
                            agentManager.toggleFeelingOrTeacher(
                                bossFeeling = it,
                                label = "Boss er Feeling ${if (it) "ON" else "OFF"} holo Boss!"
                            )
                        }
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Devil er Nijer Feeling", color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                        Text("Khusi / Mon Kharap / Rag / Boring / Excited", color = RuqaiyaColors.TextMuted, fontSize = 11.sp)
                    }
                    Switch(
                        checked = snapshot.devilFeelingEnabled,
                        onCheckedChange = {
                            agentManager.toggleFeelingOrTeacher(
                                devilFeeling = it,
                                label = "Devil er Feeling ${if (it) "ON" else "OFF"} holo Boss!"
                            )
                        }
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Hacking Sikhao Mode", color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                        Text("Safe Ethical Hacking 30-Day Teacher", color = RuqaiyaColors.TextMuted, fontSize = 11.sp)
                    }
                    Switch(
                        checked = snapshot.hackingTeacherEnabled,
                        onCheckedChange = {
                            agentManager.toggleFeelingOrTeacher(
                                hackingTeacher = it,
                                label = "Hacking Teacher ${if (it) "ON" else "OFF"} holo Boss!"
                            )
                        }
                    )
                }
            }
        }

        // Account & Logout
        RuqaiyaGlassCard(modifier = Modifier.fillMaxWidth()) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text("Account: ${snapshot.user?.email ?: "Not logged in"}", color = Color.White, fontSize = 13.sp)
                Text("UID: ${snapshot.user?.uid ?: "-"}", color = RuqaiyaColors.TextMuted, fontSize = 11.sp)
                Button(
                    onClick = { agentManager.logoutUser() },
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = RuqaiyaColors.Red),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Log out", color = Color.White, fontWeight = FontWeight.Bold)
                }
            }
        }

        Spacer(modifier = Modifier.height(82.dp))
    }
}
