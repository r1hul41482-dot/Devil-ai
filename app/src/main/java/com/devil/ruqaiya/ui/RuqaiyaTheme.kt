package com.devil.ruqaiya.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

object RuqaiyaColors {
    val Background = Color(0xFF0B0814)
    val CardGlass = Color(0xFF1A1230)
    val Violet = Color(0xFF7C3AED)
    val RoseGold = Color(0xFFE8B4A0)
    val Cyan = Color(0xFF22D3EE)
    val NeonBlue = Color(0xFF00BFFF)
    val NeonPink = Color(0xFFFF2E9E)
    val Red = Color(0xFFDC2626)
    val GreenOnline = Color(0xFF22C55E)
    val TextPrimary = Color(0xFFF8FAFC)
    val TextMuted = Color(0xFFB8AFCF)

    val VioletToRoseBrush = Brush.linearGradient(
        colors = listOf(Violet, RoseGold)
    )

    val CardRadius = 16.dp
}

@Composable
fun RuqaiyaGlassCard(
    modifier: Modifier = Modifier,
    containerColor: Color = RuqaiyaColors.CardGlass,
    borderBrush: Brush = RuqaiyaColors.VioletToRoseBrush,
    content: @Composable ColumnScope.() -> Unit
) {
    val shape = RoundedCornerShape(RuqaiyaColors.CardRadius)
    Card(
        colors = CardDefaults.cardColors(containerColor = containerColor),
        shape = shape,
        modifier = modifier.border(width = 1.dp, brush = borderBrush, shape = shape),
        content = content
    )
}

@Composable
fun CrescentMoonMark(
    modifier: Modifier = Modifier,
    sizeDp: Dp = 22.dp
) {
    Box(modifier = modifier.size(sizeDp)) {
        Canvas(modifier = Modifier.size(sizeDp)) {
            val w = size.width
            val h = size.height
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(RuqaiyaColors.RoseGold.copy(alpha = 0.35f), Color.Transparent),
                    center = Offset(w * 0.5f, h * 0.5f),
                    radius = w * 0.6f
                )
            )
            val crescent = Path().apply {
                addOval(androidx.compose.ui.geometry.Rect(Offset(w * 0.14f, h * 0.14f), Size(w * 0.72f, h * 0.72f)))
            }
            val cutout = Path().apply {
                addOval(androidx.compose.ui.geometry.Rect(Offset(w * 0.36f, h * 0.10f), Size(w * 0.62f, h * 0.62f)))
            }
            val finalPath = Path().apply {
                op(crescent, cutout, androidx.compose.ui.graphics.PathOperation.Difference)
            }
            drawPath(
                path = finalPath,
                brush = Brush.linearGradient(listOf(RuqaiyaColors.RoseGold, RuqaiyaColors.Violet))
            )
            drawCircle(
                color = RuqaiyaColors.RoseGold,
                radius = w * 0.06f,
                center = Offset(w * 0.76f, h * 0.28f)
            )
        }
    }
}
