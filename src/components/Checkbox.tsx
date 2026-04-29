import React from 'react';
import { Box, Text, useInput } from 'ink';

type Option<V extends string> = {
  label: string;
  value: V;
};

type Props<V extends string> = {
  options: Option<V>[];
  selected: Set<V>;
  onChange: (selected: Set<V>) => void;
  isFocused?: boolean;
  onSubmit?: () => void;
};

export const CheckboxList = <V extends string>({
  options,
  selected,
  onChange,
  isFocused = true,
  onSubmit,
}: Props<V>): React.JSX.Element => {
  const [cursor, setCursor] = React.useState(0);

  useInput(
    (input, key) => {
      if (key.upArrow) setCursor((c) => Math.max(0, c - 1));
      else if (key.downArrow) setCursor((c) => Math.min(options.length - 1, c + 1));
      else if (input === ' ') {
        const opt = options[cursor];
        if (!opt) return;
        const next = new Set(selected);
        if (next.has(opt.value)) next.delete(opt.value);
        else next.add(opt.value);
        onChange(next);
      } else if (key.return) {
        onSubmit?.();
      }
    },
    { isActive: isFocused },
  );

  return (
    <Box flexDirection="column">
      {options.map((opt, i) => {
        const isCursor = i === cursor;
        const isOn = selected.has(opt.value);
        return (
          <Text key={opt.value}>
            <Text color={isCursor ? 'cyan' : undefined}>{isCursor ? '▸ ' : '  '}</Text>
            <Text color={isOn ? 'green' : undefined}>{isOn ? '[x]' : '[ ]'}</Text>
            <Text> {opt.label}</Text>
          </Text>
        );
      })}
    </Box>
  );
};
