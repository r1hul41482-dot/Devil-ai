package com.devil.ruqaiya.ui
import androidx.compose.animation.core.*
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.devil.ruqaiya.R

@Composable
fun NeonInvisibleButton(
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
    content: @Composable () -> Unit
) {
    // Neon glow animated - charidike ghurbe
    val infinite = rememberInfiniteTransition(label = "neon")
    val glow by infinite.animateFloat(
        initialValue = 0.3f, targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(1200, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ), label = "glow"
    )

    Box(
        modifier = modifier
            .clip(RoundedCornerShape(20.dp))
            // Transparent glass - vitore kichu nai, pic dekha jabe
            .background(Color.White.copy(alpha = 0.02f))
            // Neon blue border - animated
            .border(
                width = 1.5.dp,
                brush = Brush.linearGradient(
                    listOf(
                        Color(0xFF00E5FF).copy(alpha = glow),
                        Color(0xFF7C4DFF).copy(alpha = 0.4f),
                        Color(0xFF00E5FF).copy(alpha = glow)
                    )
                ),
                shape = RoundedCornerShape(20.dp)
            )
            .clickable { onClick() },
        contentAlignment = Alignment.Center
    ) { content() }
}

@Composable
fun HomeTransparentScreen(
    onSearchClick: () -> Unit,
    onAssistantClick: () -> Unit,
    onAgentClick: () -> Unit,
    onVoice: () -> Unit,
    onChat: () -> Unit,
    onTasks: () -> Unit,
    onSettings: () -> Unit
) {
    Box(Modifier.fillMaxSize()) {
        // Background - tomar pic
        Image(
            painter = painterResource(id = R.drawable.ruqaiya_bg),
            contentDescription = null,
            modifier = Modifier.fillMaxSize(),
            contentScale = ContentScale.Crop
        )
        // Halka shade - neon ta valo dekha jabe
        Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = 0.15f)))

        Column(
            Modifier.fillMaxSize().padding(16.dp),
            verticalArrangement = Arrangement.SpaceBetween
        ) {
            // Top - Ruqaiya Pro
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("✦ Ruqaiya Pro", color = Color.White, fontSize = 20.sp)
                Spacer(Modifier.weight(1f))
                Text("🔔", fontSize = 22.sp)
            }

            Spacer(Modifier.weight(1f))

            // Search - invisible kintu neon border ache
            NeonInvisibleButton(
                modifier = Modifier.fillMaxWidth().height(54.dp),
                onClick = onSearchClick
            ) { Text("Ask me anything...", color = Color.White.copy(alpha = 0.7f), fontSize = 14.sp) }

            Spacer(Modifier.height(12.dp))

            // Assistant + Agent - sem jaygay
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                NeonInvisibleButton(Modifier.weight(1f).height(110.dp), onClick = onAssistantClick) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text("🤖", fontSize = 26.sp)
                        Text("Assistant", color = Color.White, fontSize = 14.sp)
                    }
                }
                NeonInvisibleButton(Modifier.weight(1f).height(110.dp), onClick = onAgentClick) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text("✨", fontSize = 26.sp)
                        Text("Agent", color = Color.White, fontSize = 14.sp)
                    }
                }
            }

            Spacer(Modifier.height(12.dp))

            // Voice Chat Tasks Settings - 4 ta invisible boton
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                listOf("🎙 Voice" to onVoice, "💬 Chat" to onChat, "✅ Tasks" to onTasks, "⚙️ Settings" to onSettings).forEach { (label, click) ->
                    NeonInvisibleButton(Modifier.size(72.dp), onClick = click) {
                        Text(label.split(" ")[0], fontSize = 22.sp)
                    }
                }
            }

            Spacer(Modifier.height(12.dp))

            // Bottom Nav - invisible + neon
            NeonInvisibleButton(Modifier.fillMaxWidth().height(58.dp), onClick = {}) {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                    Text("🏠", fontSize = 22.sp)
                    Text("🔍", fontSize = 22.sp)
                    Text("📊", fontSize = 22.sp)
                    Text("👤", fontSize = 22.sp)
                }
            }
        }
    }
}
