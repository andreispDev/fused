// The app is black, white and gray: colorful emojis (and the space before them) are dropped,
// also from answers saved before the model was told not to use them.
const EMOJI =
  / ?(?:\p{Extended_Pictographic}|\p{Regional_Indicator})[\u{FE0F}\u{200D}\p{Emoji_Modifier}]*/gu;

/** The text without colorful emojis. */
export function withoutEmojis(text: string): string {
  return text.replace(EMOJI, "");
}
