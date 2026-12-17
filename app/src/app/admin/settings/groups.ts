/** Shape of the settings page; shared by the server page and the client form. */
export type SettingKey = {
  key: string;
  label: string;
  type?: "number" | "text" | "toggle";
  /** a fixed set of choices: [stored value, what it means] */
  options?: [string, string][];
};
export type Group = { title: string; note?: string; keys: SettingKey[] };

export const sectionId = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
