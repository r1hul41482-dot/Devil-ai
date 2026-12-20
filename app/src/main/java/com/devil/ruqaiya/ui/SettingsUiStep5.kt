package com.devil.ruqaiya.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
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
fun SettingsStep5BackupSection() {
    var autoBackup by remember { mutableStateOf(true) }

    RuqaiyaGlassCard(modifier = Modifier.fillMaxWidth()) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text(
                text = "Backup & About",
                color = RuqaiyaColors.RoseGold,
                fontWeight = FontWeight.Bold,
                fontSize = 16.sp
            )

            Text(
                text = "Tomar sob settings ar data safe thakbe.",
                color = RuqaiyaColors.TextMuted,
                fontSize = 13.sp
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Auto Backup",
                    color = RuqaiyaColors.TextPrimary,
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Bold
                )
                androidx.compose.material3.Switch(
                    checked = autoBackup,
                    onCheckedChange = { autoBackup = it },
                    colors = androidx.compose.material3.SwitchDefaults.colors(
                        checkedThumbColor = RuqaiyaColors.RoseGold,
                        checkedTrackColor = RuqaiyaColors.RoseGold.copy(alpha = 0.4f)
                    )
                )
            }

            Text(
                text = "App Version: Ruqaiya Pro V23",
                color = RuqaiyaColors.TextMuted,
                fontSize = 13.sp
            )

            Text(
                text = "Made by Devil Boy • For Ruqaiya",
                color = RuqaiyaColors.RoseGold,
                fontSize = 13.sp,
                fontWeight = FontWeight.Bold
            )
        }
    }
}
