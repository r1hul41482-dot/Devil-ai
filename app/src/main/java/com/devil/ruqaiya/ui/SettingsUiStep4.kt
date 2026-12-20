package com.devil.ruqaiya.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable
fun SettingsStep4OwnerSection() {
    var darkMode by remember { mutableStateOf(true) }
    var voiceOn by remember { mutableStateOf(true) }
    var notifyOn by remember { mutableStateOf(true) }
    var autoAgent by remember { mutableStateOf(false) }

    Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
        RuqaiyaGlassCard(modifier = Modifier.fillMaxWidth()) {
            Row(modifier = Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                CrescentMoonMark(sizeDp = 48.dp)
                Column {
                    Text("Robel Islam", fontSize = 20.sp, fontWeight = FontWeight.Bold, color = RuqaiyaColors.RoseGold)
                    Text("Devil Boy • Owner", fontSize = 13.sp, color = RuqaiyaColors.MutedText)
                    Text("Ruqaiya Pro V23 • Premium", fontSize = 12.sp, color = RuqaiyaColors.MutedText)
                }
            }
        }
        RuqaiyaGlassCard(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text("Step 4 • Preferences", fontSize = 16.sp, fontWeight = FontWeight.Bold, color = RuqaiyaColors.RoseGold)
                Step4ToggleRow("Dark Mode", darkMode) { darkMode = it }
                Step4ToggleRow("Voice Assistant", voiceOn) { voiceOn = it }
                Step4ToggleRow("Notifications", notifyOn) { notifyOn = it }
                Step4ToggleRow("Auto Agent", autoAgent) { autoAgent = it }
            }
        }
        RuqaiyaGlassCard(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text("About", fontSize = 16.sp, fontWeight = FontWeight.Bold, color = RuqaiyaColors.RoseGold)
                Text("Ruqaiya Pro V23 - 30 Agents, Voice, Chat & Automation.", fontSize = 13.sp, color = RuqaiyaColors.MutedText)
                Text("Owner: Robel Islam", fontSize = 13.sp, color = RuqaiyaColors.MutedText)
            }
        }
    }
}

@Composable
fun Step4ToggleRow(label: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
        Text(label, fontSize = 15.sp, color = RuqaiyaColors.TextPrimary)
        Switch(checked = checked, onCheckedChange = onChange, colors = SwitchDefaults.colors(checkedThumbColor = RuqaiyaColors.RoseGold, checkedTrackColor = RuqaiyaColors.RoseGold.copy(alpha = 0.4f)))
    }
}
