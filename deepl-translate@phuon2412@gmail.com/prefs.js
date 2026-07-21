import Adw from "gi://Adw";
import Gtk from "gi://Gtk";

import { ExtensionPreferences, gettext as _ } from "resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js";
import { LANGS, TRANSLATE_TOOLS } from "./constant.js";

export default class ExamplePreferences extends ExtensionPreferences {
  fillPreferencesWindow(window) {
    const settings = this.getSettings();

    // Create a preferences page, with a single group
    const page = new Adw.PreferencesPage({
      title: _("General"),
      icon_name: "dialog-information-symbolic",
    });
    window.add(page);

    const group = new Adw.PreferencesGroup({
      title: _("Translation"),
      description: _("Translate your text with selected API"),
    });
    page.add(group);

    // Create Source Language row
    const tools = new Adw.ComboRow({
      title: "Tool",
      model: new Gtk.StringList({
        strings: TRANSLATE_TOOLS.map(([, label]) => label),
      }),
    });
    this._loadChoice(settings, TRANSLATE_TOOLS, "tools", tools);
    group.add(tools);

    // Create API Key row
    const apiKey = new Adw.PasswordEntryRow({
      title: _("API Key"),
    });
    // Load text from settings
    settings.bind("api-key", apiKey, "text", 0);
    group.add(apiKey);

    // Create Source Language row
    const sourceLang = new Adw.ComboRow({
      title: "Source Language",
      model: new Gtk.StringList({
        strings: LANGS.map(([, label]) => label),
      }),
    });
    this._loadChoice(settings, LANGS, "source-lang", sourceLang);
    group.add(sourceLang);

    // Create Target Language row
    const targetLang = new Adw.ComboRow({
      title: "Target Language",
      model: new Gtk.StringList({
        strings: LANGS.map(([, label]) => label),
      }),
    });
    this._loadChoice(settings, LANGS, "target-lang", targetLang);
    group.add(targetLang);
  }

  _loadChoice(settings, choiceList, choiceId, row) {
    const savedLang = settings.get_string(choiceId);
    const loadedIndex = choiceList.findIndex(([code]) => code === savedLang);
    log(`Loaded Index:` + loadedIndex);
    // Load choice value if value exists
    row.selected = loadedIndex >= 0 ? loadedIndex : 0;
    // Set choice with choice Id while selecting any drop-down
    row.connect("notify::selected", (row) => {
      settings.set_string(choiceId, choiceList[row.selected][0]);
    });
  }
}
