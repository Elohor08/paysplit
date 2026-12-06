export default function getErrorMessage(error) {
  if (!error.response) return "Network error. Check your connection and try again.";
  const message = error.response.data?.message;
  if (Array.isArray(message)) return message[0];
  return message || "Something went wrong. Please try again.";
}