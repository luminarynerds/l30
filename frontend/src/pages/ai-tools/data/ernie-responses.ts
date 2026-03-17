/**
 * Demo response logic for the Ask Ernie chatbot.
 * Maps user message keywords to themed responses.
 */
export function getDemoResponse(userMessage: string): string {
  const lower = userMessage.toLowerCase()

  if (lower.includes('cozy')) {
    return "*slow blink* 😸\n\nFor a cozy read, I'd suggest \"The Thursday Murder Club\" by Richard Osman. It's warm, funny, and has that perfect \"curl up with a blanket\" vibe. Or if you want something more whimsical, try \"Remarkably Bright\" by Catherine Blyth.\n\nWe have both in our collection. Ask staff if you'd like help finding them!"
  }
  if (lower.includes('page-turner') || lower.includes("can't put it down")) {
    return "*flicks tail excitedly* 📖\n\nYou need \"The Thursday Murder Club\" sequel \"The Man Who Died Twice\" or \"A Good Girl's Guide to Murder\" by Holly Jackson. Both are absolutely gripping!\n\nWe also have thriller collections if you want something darker. Stop by and we'll get you hooked."
  }
  if (lower.includes('laugh') || lower.includes('funny')) {
    return "*judges silently but approves* 😹\n\n\"Remarkably Bright\" or \"Daisy Jones & The Six\" by Taylor Jenkins Reid will have you laughing. For something drier, try Christopher Moore's novels.\n\nWe've got a whole humor section. I may judge your taste, but I respect it."
  }
  if (lower.includes('library hours') || lower.includes('hour')) {
    return "*stretches* ⏰\n\nWe're open:\nMonday-Thursday: 9 AM - 8 PM\nFriday-Saturday: 10 AM - 6 PM\nSunday: 9 AM - 8 PM\n\nWe're here to help!"
  }
  if (lower.includes('wifi') || lower.includes('password')) {
    return "*tail swish* 🔐\n\nThe WiFi password is: SCLibrary2019!\n\nI could tell you I judge people who ask me this, but honestly... I do."
  }
  if (lower.includes('event') || lower.includes('coming')) {
    return "*ears perk up* 🎉\n\nWe have events happening regularly! Stop by the desk or check our website for the latest schedule.\n\nI'd tell you more, but I'm a cat. Details aren't my strong suit."
  }

  return "*slow blink* 😸\n\nI can help with library hours, WiFi passwords, book recommendations, or general library questions. What would you like to know?"
}
