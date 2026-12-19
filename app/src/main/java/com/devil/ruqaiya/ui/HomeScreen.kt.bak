package com.devil.ruqaiya.ui

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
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
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Brush
import androidx.compose.material.icons.filled.Chat
import androidx.compose.material.icons.filled.EditNote
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.devil.ruqaiya.R
import com.devil.ruqaiya.agent.AgentManager
import com.devil.ruqaiya.data.AppDataSnapshot
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.sin

@Composable
fun HomeScreen(
    agentManager: AgentManager,
    snapshot: AppDataSnapshot,
    onOpenSettings: () -> Unit,
    onOpenChat: () -> Unit,
    onOpenAgents: (Int) -> Unit,
    onOpenMicSheet: () -> Unit
) {
    val isListening by agentManager.voiceAgent.isListening.collectAsState()
    val isSpeaking by agentManager.voiceAgent.isSpeaking.collectAsState()
    val voiceLevel by agentManager.voiceAgent.voiceLevel.collectAsState()
    var queryText by remember { mutableStateOf("") }

    val homeUi = snapshot.homeUi

    val infinite = rememberInfiniteTransition(label = "homePulse")
    val pulseScale by infinite.animateFloat(
        initialValue = 1f,
        targetValue = if (isListening || isSpeaking) 1.06f else 1.02f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = if (isListening || isSpeaking) 600 else 1600),
            repeatMode = RepeatMode.Reverse
        ),
        label = "orbPulse"
    )
    val wavePhase by infinite.animateFloat(
        initialValue = 0f,
        targetValue = (2f * PI).toFloat(),
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 1100, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "wavePhase"
    )

    val quickActions = listOf(
        Triple("Open App", 17) { onOpenAgents(17) },
        Triple("Call Contact", 27) { onOpenAgents(27) },
        Triple("WhatsApp Search", 17) { onOpenAgents(17) },
        Triple("Build Website", 4) { onOpenAgents(4) },
        Triple("Sketch Photo", 5) { onOpenAgents(5) },
        Triple("Budget Khata", 14) { onOpenAgents(14) },
        Triple("30 Agents Hub", 1) { onOpenAgents(1) }
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(RuqaiyaColors.Background)
    ) {
        // Ambient Violet + Rose-Gold Cosmic Glow
        Canvas(modifier = Modifier.fillMaxSize()) {
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(RuqaiyaColors.NeonBlue.copy(alpha = 0.30f), Color.Transparent),
                    center = Offset(size.width * 0.5f, size.height * 0.16f),
                    radius = size.width * 0.72f
                ),
                center = Offset(size.width * 0.5f, size.height * 0.16f),
                radius = size.width * 0.72f
            )
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(RuqaiyaColors.NeonPink.copy(alpha = 0.12f), Color.Transparent),
                    center = Offset(size.width * 0.5f, size.height * 0.45f),
                    radius = size.width * 0.65f
                ),
                center = Offset(size.width * 0.5f, size.height * 0.45f),
                radius = size.width * 0.65f
            )
            drawRect(
                color = RuqaiyaColors.NeonBlue.copy(alpha = if (isListening || isSpeaking) 0.35f + voiceLevel * 0.5f else 0.18f),
                style = Stroke(width = 7f)
            )
        }

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 16.dp, vertical = 14.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // Top Header with Crescent Moon Identity + Glowing Text + Settings
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                CrescentMoonMark(sizeDp = 30.dp)

                Text(
                    text = "RUQAIYA - YOUR AI ASSISTANT",
                    style = TextStyle(
                        fontSize = 13.sp,
                        fontWeight = FontWeight.ExtraBold,
                        letterSpacing = 1.2.sp,
                        brush = Brush.horizontalGradient(
                            listOf(RuqaiyaColors.RoseGold, Color.White, RuqaiyaColors.Violet)
                        )
                    ),
                    textAlign = TextAlign.Center,
                    modifier = Modifier.weight(1f).padding(horizontal = 8.dp)
                )

                IconButton(
                    onClick = onOpenSettings,
                    modifier = Modifier
                        .size(36.dp)
                        .clip(CircleShape)
                        .background(RuqaiyaColors.CardGlass)
                        .border(1.dp, RuqaiyaColors.VioletToRoseBrush, CircleShape)
                ) {
                    Icon(
                        imageVector = Icons.Default.Settings,
                        contentDescription = "Settings",
                        tint = RuqaiyaColors.RoseGold,
                        modifier = Modifier.size(18.dp)
                    )
                }
            }

            // Top Mascot Banner (R.drawable.ruqaiya_banner or custom photoUri)
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(132.dp)
                    .clip(RoundedCornerShape(RuqaiyaColors.CardRadius))
                    .background(RuqaiyaColors.CardGlass)
                    .border(1.dp, RuqaiyaColors.VioletToRoseBrush, RoundedCornerShape(RuqaiyaColors.CardRadius))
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
                        contentDescription = "Ruqaiya Mascot Banner",
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxSize()
                    )
                }

                // Bottom gradient scrim + Greeting overlay
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(
                            Brush.verticalGradient(
                                listOf(
                                    Color.Transparent,
                                    Color(0xBB0B0814)
                                )
                            )
                        )
                        .padding(12.dp),
                    contentAlignment = Alignment.BottomStart
                ) {
                    Column {
                        Text(
                            text = "Assalamu Alaikum Boss",
                            color = RuqaiyaColors.RoseGold,
                            fontWeight = FontWeight.Bold,
                            fontSize = 15.sp
                        )
                        Text(
                            text = "${snapshot.assistant.personality} · ${snapshot.owner.name}",
                            color = RuqaiyaColors.TextPrimary.copy(alpha = 0.85f),
                            fontSize = 11.sp
                        )
                    }
                }
            }

            // Center 190dp Mic Orb: black center, double violet/rose-gold glowing rings + shadow, 72dp white mic, horizontal light line
            Box(
                modifier = Modifier
                    .scale(pulseScale * (1f + voiceLevel * 0.07f))
                    .size(190.dp)
                    .shadow(
                        elevation = 22.dp,
                        shape = CircleShape,
                        ambientColor = RuqaiyaColors.NeonBlue,
                        spotColor = RuqaiyaColors.NeonBlue
                    )
                    .clip(CircleShape)
                    .clickable { onOpenMicSheet() },
                contentAlignment = Alignment.Center
            ) {
                Canvas(modifier = Modifier.fillMaxSize()) {
                    val cx = size.width / 2f
                    val cy = size.height / 2f
                    val r = size.minDimension / 2f

                    // Outer ambient radial halo
                    drawCircle(
                        brush = Brush.radialGradient(
                            colors = listOf(
                                RuqaiyaColors.NeonBlue.copy(alpha = 0.45f + voiceLevel * 0.4f),
                                Color.Transparent
                            ),
                            center = Offset(cx, cy),
                            radius = r
                        ),
                        radius = r,
                        center = Offset(cx, cy)
                    )

                    for (i in 0..2) {
                        val grow = ((wavePhase / 6.283f) * 34f + i * 12f) % 36f
                        drawCircle(
                            color = RuqaiyaColors.NeonBlue.copy(alpha = (1f - grow / 36f) * (0.15f + voiceLevel * 0.55f)),
                            radius = r - 16f + grow,
                            center = Offset(cx, cy),
                            style = Stroke(width = 3f)
                        )
                    }
                    // Solid black orb center
                    drawCircle(
                        color = Color(0xFF05030A),
                        radius = r - 18f,
                        center = Offset(cx, cy)
                    )

                    // Outer violet-to-rose-gold ring
                    drawCircle(
                        brush = Brush.linearGradient(listOf(RuqaiyaColors.NeonBlue, Color(0xFF7DF9FF))),
                        radius = r - 12f,
                        center = Offset(cx, cy),
                        style = Stroke(width = 5.5f)
                    )

                    // Inner rose-gold-to-violet ring
                    drawCircle(
                        brush = Brush.linearGradient(listOf(Color(0xFF7DF9FF), RuqaiyaColors.NeonBlue)),
                        radius = r - 24f,
                        center = Offset(cx, cy),
                        style = Stroke(width = 2.8f)
                    )

                    // Horizontal light line through the orb
                    drawLine(
                        brush = Brush.horizontalGradient(
                            listOf(
                                Color.Transparent,
                                RuqaiyaColors.NeonBlue,
                                Color.White,
                                RuqaiyaColors.NeonBlue,
                                Color.Transparent
                            )
                        ),
                        start = Offset(14f, cy),
                        end = Offset(size.width - 14f, cy),
                        strokeWidth = 3.2f,
                        cap = StrokeCap.Round
                    )
                }

                Icon(
                    imageVector = Icons.Default.Mic,
                    contentDescription = "Tap to Talk",
                    tint = RuqaiyaColors.NeonBlue,
                    modifier = Modifier.size(72.dp)
                )
            }

            // "Tap to Talk" + Animated Voice Waveform Bars
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Text(
                    text = when {
                        isListening -> "Listening..."
                        isSpeaking -> "Speaking..."
                        else -> "Tap to Talk"
                    },
                    fontSize = 15.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = if (isListening) RuqaiyaColors.Cyan else RuqaiyaColors.RoseGold
                )

                VoiceWaveformBars(
                    isActive = isListening || isSpeaking,
                    amplitude = voiceLevel,
                    phase = wavePhase
                )
            }

            // Rounded search bar "Ask me anything..." with sparkle icon
            OutlinedTextField(
                value = queryText,
                onValueChange = { queryText = it },
                placeholder = { Text("Ask me anything...", color = RuqaiyaColors.TextMuted) },
                singleLine = true,
                shape = RoundedCornerShape(24.dp),
                leadingIcon = {
                    Icon(
                        imageVector = Icons.Default.AutoAwesome,
                        contentDescription = "Sparkle",
                        tint = RuqaiyaColors.RoseGold
                    )
                },
                trailingIcon = {
                    IconButton(onClick = {
                        val q = queryText.trim()
                        if (q.isNotBlank()) {
                            queryText = ""
                            agentManager.sendChatOrCommand(q)
                            onOpenChat()
                        }
                    }) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Filled.Send,
                            contentDescription = "Send",
                            tint = RuqaiyaColors.Cyan
                        )
                    }
                },
                colors = OutlinedTextFieldDefaults.colors(
                    focusedContainerColor = RuqaiyaColors.CardGlass,
                    unfocusedContainerColor = RuqaiyaColors.CardGlass,
                    focusedBorderColor = RuqaiyaColors.RoseGold,
                    unfocusedBorderColor = RuqaiyaColors.Violet.copy(alpha = 0.7f),
                    focusedTextColor = Color.White,
                    unfocusedTextColor = Color.White
                ),
                modifier = Modifier.fillMaxWidth()
            )

            // Three glowing glass cards in a row: Chat, Create Image, Write (16dp radius, 1dp violet->rose border)
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                if (homeUi.showCardChat) {
                    HomeGlassActionCard(
                        title = "Chat",
                        subtitle = "Banglish AI",
                        icon = Icons.Default.Chat,
                        accentTint = RuqaiyaColors.Violet,
                        modifier = Modifier.weight(1f),
                        onClick = onOpenChat
                    )
                }
                if (homeUi.showCardImage) {
                    HomeGlassActionCard(
                        title = "Create Image",
                        subtitle = "Sketch Art",
                        icon = Icons.Default.Brush,
                        accentTint = RuqaiyaColors.RoseGold,
                        modifier = Modifier.weight(1f),
                        onClick = { onOpenAgents(5) }
                    )
                }
                if (homeUi.showCardWrite) {
                    HomeGlassActionCard(
                        title = "Write",
                        subtitle = "Notes & Code",
                        icon = Icons.Default.EditNote,
                        accentTint = RuqaiyaColors.Cyan,
                        modifier = Modifier.weight(1f),
                        onClick = { onOpenAgents(6) }
                    )
                }
            }

            // Quick Action Chips for 30 native agents
            LazyRow(
                contentPadding = PaddingValues(horizontal = 2.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                itemsIndexed(quickActions) { idx, item ->
                    val isVisible = (homeUi.quickActionsMask and (1 shl idx)) != 0
                    if (isVisible) {
                        Card(
                            colors = CardDefaults.cardColors(containerColor = RuqaiyaColors.CardGlass),
                            shape = RoundedCornerShape(RuqaiyaColors.CardRadius),
                            modifier = Modifier
                                .border(1.dp, RuqaiyaColors.VioletToRoseBrush, RoundedCornerShape(RuqaiyaColors.CardRadius))
                                .clickable { item.third() }
                        ) {
                            Text(
                                text = item.first,
                                color = RuqaiyaColors.TextPrimary,
                                fontWeight = FontWeight.Medium,
                                fontSize = 12.sp,
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                            )
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(82.dp))
        }
    }
}

@Composable
private fun VoiceWaveformBars(
    isActive: Boolean,
    amplitude: Float,
    phase: Float
) {
    Row(
        modifier = Modifier
            .fillMaxWidth(0.68f)
            .height(28.dp),
        horizontalArrangement = Arrangement.spacedBy(4.dp, Alignment.CenterHorizontally),
        verticalAlignment = Alignment.CenterVertically
    ) {
        val barCount = 16
        val effectiveAmp = if (isActive) amplitude.coerceIn(0.28f, 1f) else 0.18f
        for (i in 0 until barCount) {
            val env = 1f - abs(i - (barCount - 1) / 2f) / (barCount / 2f)
            val wave = abs(sin(phase + i * 0.6f))
            val barH = (6f + 20f * wave * effectiveAmp * (0.45f + env * 0.55f)).dp
            Box(
                modifier = Modifier
                    .size(width = 4.dp, height = barH)
                    .clip(RoundedCornerShape(4.dp))
                    .background(
                        Brush.verticalGradient(
                            if (isActive) listOf(RuqaiyaColors.NeonPink, Color(0xFFFF7AC3))
                            else listOf(RuqaiyaColors.NeonPink.copy(alpha = 0.55f), RuqaiyaColors.NeonBlue)
                        )
                    )
            )
        }
    }
}

@Composable
private fun HomeGlassActionCard(
    title: String,
    subtitle: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    accentTint: Color,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    RuqaiyaGlassCard(
        modifier = modifier.clickable(onClick = onClick)
    ) {
        Column(
            modifier = Modifier.padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(5.dp),
            horizontalAlignment = Alignment.Start
        ) {
            Icon(
                imageVector = icon,
                contentDescription = title,
                tint = accentTint,
                modifier = Modifier.size(22.dp)
            )
            Text(
                text = title,
                color = Color.White,
                fontWeight = FontWeight.Bold,
                fontSize = 13.sp,
                maxLines = 1
            )
            Text(
                text = subtitle,
                color = RuqaiyaColors.TextMuted,
                fontSize = 10.sp,
                maxLines = 1
            )
        }
    }
}
