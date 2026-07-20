export type FieldHelpHeaderProps = {
  title: string;
  help: string;
  sx?: any;
};

export type EmojiTarget =
  | { type: "field"; fieldIdx: number }
  | { type: "option"; fieldIdx: number; optIdx: number };
