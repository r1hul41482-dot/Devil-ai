package com.devil.ruqaiya.ui

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.automirrored.filled.VolumeUp
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.devil.ruqaiya.R
import com.devil.ruqaiya.agent.AgentManager
import com.devil.ruqaiya.data.AppDataSnapshot

@Composable
fun ChatScreen(
    agentManager: AgentManager,
    snapshot: AppDataSnapshot,
    onOpenMicSheet: () -> Unit,
    onOpenHistory: () -> Unit = {}
) {
    val messages by agentManager.chatMessages.collectAsState()
    val isThinking by agentManager.isThinking.collectAsState()
    var inputText by remember { mutableStateOf("") }
    var pickedUri by remember { mutableStateOf<Uri?>(null) }
    var pickedName by remember { mutableStateOf<String?>(null) }
    val filePicker = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri -> if (uri != null) { pickedUri = uri; pickedName = uri.lastPathSegment?.substringAfterLast("/") ?: "File" } }
    val clipboard = LocalClipboardManager.current

    val suggestionChips = listOf(
        "Assalamu Alaikum",
        "Ajker mood kemon?",
        "WhatsApp kholo",
        "Ekta website banao",
        "Ajke 200 khoroch",
        "Gan sunao"
    )

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(RuqaiyaColors.Background)
            .padding(bottom = 74.dp)
    ) {
        // Header: Circular mascot avatar + "Ruqaiya" + green "Online" pill + History + Mic
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(RuqaiyaColors.CardGlass)
                .border(1.dp, RuqaiyaColors.VioletToRoseBrush, RoundedCornerShape(0.dp))
                .padding(horizontal = 14.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.weight(1f)
            ) {
                Box(
                    modifier = Modifier
                        .size(44.dp)
                        .clip(CircleShape)
                        .border(1.5.dp, RuqaiyaColors.VioletToRoseBrush, CircleShape)
                ) {
                    if (snapshot.assistant.photoUri.isNotBlank()) {
                        AsyncImage(
                            model = snapshot.assistant.photoUri,
                            contentDescription = snapshot.assistant.name,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize()
                        )
                    } else {
                        Image(
                            painter = painterResource(id = R.drawable.ruqaiya_banner),
                            contentDescription = "Ruqaiya Avatar",
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize()
                        )
                    }
                }

                Column {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Text(
                            text = snapshot.assistant.name,
                            color = Color.White,
                            fontWeight = FontWeight.Bold,
                            fontSize = 17.sp
                        )
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp),
                            modifier = Modifier
                                .clip(RoundedCornerShape(50))
                                .background(RuqaiyaColors.GreenOnline.copy(alpha = 0.18f))
                                .border(1.dp, RuqaiyaColors.GreenOnline.copy(alpha = 0.65f), RoundedCornerShape(50))
                                .padding(horizontal = 8.dp, vertical = 2.dp)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(6.dp)
                                    .clip(CircleShape)
                                    .background(RuqaiyaColors.GreenOnline)
                            )
                            Text(
                                text = "Online",
                                color = Color(0xFF86EFAC),
                                fontSize = 10.sp,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                    }
                    Text(
                        text = "${snapshot.assistant.personality} · ${snapshot.assistant.language}",
                        color = RuqaiyaColors.RoseGold,
                        fontSize = 11.sp
                    )
                }
            }

            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                IconButton(
                    onClick = onOpenHistory,
                    modifier = Modifier
                        .size(38.dp)
                        .clip(CircleShape)
                        .background(RuqaiyaColors.Background)
                        .border(1.dp, RuqaiyaColors.VioletToRoseBrush, CircleShape)
                ) {
                    Icon(Icons.Default.History, contentDescription = "History", tint = RuqaiyaColors.Cyan, modifier = Modifier.size(18.dp))
                }
                IconButton(
                    onClick = onOpenMicSheet,
                    modifier = Modifier
                        .size(38.dp)
                        .clip(CircleShape)
                        .background(Brush.linearGradient(listOf(RuqaiyaColors.Violet, RuqaiyaColors.RoseGold)))
                ) {
                    Icon(Icons.Default.Mic, contentDescription = "Voice", tint = Color.White, modifier = Modifier.size(19.dp))
                }
            }
        }

        if (isThinking) {
            LinearProgressIndicator(
                modifier = Modifier.fillMaxWidth(),
                color = RuqaiyaColors.RoseGold,
                trackColor = RuqaiyaColors.CardGlass
            )
        }

        // Chat bubbles: Left dark violet (#1A1230), Right rose gradient (#7C3AED -> #8B4A62 -> #B8766A), zero overlap
        LazyColumn(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
                .padding(horizontal = 12.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            items(messages, key = { it.id }) { msg ->
                val isUser = msg.role == "user"
                val bubbleShape = if (isUser) {
                    RoundedCornerShape(topStart = 16.dp, topEnd = 4.dp, bottomStart = 16.dp, bottomEnd = 16.dp)
                } else {
                    RoundedCornerShape(topStart = 4.dp, topEnd = 16.dp, bottomStart = 16.dp, bottomEnd = 16.dp)
                }

                val rightRoseBrush = Brush.linearGradient(
                    colors = listOf(Color(0xFF7C3AED), Color(0xFF9D5477), Color(0xFFC98778))
                )
                val leftVioletBrush = Brush.linearGradient(
                    colors = listOf(RuqaiyaColors.CardGlass, Color(0xFF231742))
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = if (isUser) Arrangement.End else Arrangement.Start
                ) {
                    Box(
                        modifier = Modifier
                            .widthIn(max = 310.dp)
                            .clip(bubbleShape)
                            .background(if (isUser) rightRoseBrush else leftVioletBrush)
                            .border(
                                width = 1.dp,
                                brush = if (isUser) {
                                    Brush.linearGradient(listOf(RuqaiyaColors.RoseGold, RuqaiyaColors.Violet))
                                } else {
                                    RuqaiyaColors.VioletToRoseBrush
                                },
                                shape = bubbleShape
                            )
                    ) {
                        Column(modifier = Modifier.padding(13.dp)) {
                            Text(
                                text = if (isUser) "Boss ${snapshot.owner.name}" else snapshot.assistant.name,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (isUser) Color(0xFFFFEDE6) else RuqaiyaColors.RoseGold
                            )
                            Spacer(modifier = Modifier.size(4.dp))
                            Text(
                                text = msg.content,
                                color = Color.White,
                                fontSize = 14.sp
                            )

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.End
                            ) {
                                TextButton(onClick = {
                                    clipboard.setText(AnnotatedString(msg.content))
                                    agentManager.announce("Copy holo Boss!", speakToo = false)
                                }) {
                                    Icon(Icons.Default.ContentCopy, null, tint = Color(0xFFE2E8F0), modifier = Modifier.size(13.dp))
                                    Spacer(Modifier.size(4.dp))
                                    Text("Copy", fontSize = 11.sp, color = Color(0xFFE2E8F0))
                                }
                                if (!isUser) {
                                    TextButton(onClick = { agentManager.regenerateLastChat() }) {
                                        Icon(Icons.Default.Refresh, null, tint = RuqaiyaColors.RoseGold, modifier = Modifier.size(13.dp))
                                        Spacer(Modifier.size(4.dp))
                                        Text("Regenerate", fontSize = 11.sp, color = RuqaiyaColors.RoseGold)
                                    }
                                    TextButton(onClick = { agentManager.voiceAgent.speak(msg.content) }) {
                                        Icon(Icons.AutoMirrored.Filled.VolumeUp, null, tint = RuqaiyaColors.Cyan, modifier = Modifier.size(13.dp))
                                        Spacer(Modifier.size(4.dp))
                                        Text("Speak", fontSize = 11.sp, color = RuqaiyaColors.Cyan)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        // Suggestion chips row
        LazyRow(
            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier.fillMaxWidth()
        ) {
            items(suggestionChips) { chip ->
                Text(
                    text = chip,
                    color = RuqaiyaColors.RoseGold,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Medium,
                    modifier = Modifier
                        .clip(RoundedCornerShape(RuqaiyaColors.CardRadius))
                        .background(RuqaiyaColors.CardGlass)
                        .border(1.dp, RuqaiyaColors.VioletToRoseBrush, RoundedCornerShape(RuqaiyaColors.CardRadius))
                        .clickable { agentManager.sendChatOrCommand(chip) }
                        .padding(horizontal = 12.dp, vertical = 7.dp)
                )
            }
        }

        // Bottom input bar with Mic + Send
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(RuqaiyaColors.CardGlass)
                .padding(horizontal = 12.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            IconButton(
                onClick = { filePicker.launch("*/*") },
                modifier = Modifier
                    .size(44.dp)
                    .clip(CircleShape)
                    .background(RuqaiyaColors.Background)
                    .border(1.dp, RuqaiyaColors.VioletToRoseBrush, CircleShape)
            ) {
                Text("📎", fontSize = 20.sp)
            }

            IconButton(
                onClick = onOpenMicSheet,
                modifier = Modifier
                    .size(44.dp)
                    .clip(CircleShape)
                    .background(RuqaiyaColors.Background)
                    .border(1.dp, RuqaiyaColors.VioletToRoseBrush, CircleShape)
            ) {
                Icon(Icons.Default.Mic, contentDescription = "Voice Mic", tint = RuqaiyaColors.RoseGold)
            }

            OutlinedTextField(
                value = inputText,
                onValueChange = { inputText = it },
                placeholder = { Text("Message ${snapshot.assistant.name}...", color = RuqaiyaColors.TextMuted) },
                singleLine = true,
                shape = RoundedCornerShape(22.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedContainerColor = RuqaiyaColors.Background,
                    unfocusedContainerColor = RuqaiyaColors.Background,
                    focusedBorderColor = RuqaiyaColors.RoseGold,
                    unfocusedBorderColor = RuqaiyaColors.Violet.copy(alpha = 0.6f),
                    focusedTextColor = Color.White,
                    unfocusedTextColor = Color.White
                ),
                modifier = Modifier.weight(1f)
            )

            Box(
                modifier = Modifier
                    .size(46.dp)
                    .clip(CircleShape)
                    .background(Brush.linearGradient(listOf(RuqaiyaColors.Violet, RuqaiyaColors.RoseGold))),
                contentAlignment = Alignment.Center
            ) {
                IconButton(onClick = {
                    val clean = inputText.trim()
                    if (pickedUri != null) { agentManager.sendChatOrCommand("📎 ${pickedName ?: "File"} pathalam"); pickedUri = null; pickedName = null }
                    if (clean.isNotBlank()) {
                        inputText = ""
                        agentManager.sendChatOrCommand(clean)
                    }
                }) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Filled.Send,
                        contentDescription = "Send",
                        tint = Color.White
                    )
                }
            }
        }
    }
}
