import GLib from "gi://GLib";
import Soup from "gi://Soup?version=3.0";
import { DEEPL_FREE_ENDPOINT } from "./constant.js";

export async function deepLTranslateText({ apiKey, text, sourceLang, targetLang }) {
  const session = new Soup.Session();
  const message = Soup.Message.new("POST", DEEPL_FREE_ENDPOINT + "/v2/translate");

  if (apiKey) {
    message.request_headers.append("Authorization", `DeepL-Auth-Key ${apiKey}`);
  }

  const bodyText = [text];
  const body = {
    text: bodyText,
    source_lang: sourceLang,
    target_lang: targetLang,
  };
  const jsonBody = JSON.stringify(body);
  const bytesBody = GLib.Bytes.new(new TextEncoder().encode(jsonBody));

  message.set_request_body_from_bytes("application/json", bytesBody);

  try {
    const bytes = await session.send_and_read_async(message, GLib.PRIORITY_DEFAULT, null);

    if (message.status_code === 200 || message.status_code === 201) {
      const decoder = new TextDecoder("utf-8");
      return JSON.parse(decoder.decode(bytes.toArray()));
    }

    return null;
  } catch (error) {
    logError(`Translate failed: ${error}`);
    return null;
  }
}
