import React from 'react';
import { Box, Text } from 'ink';
import TextInput from 'ink-text-input';

type Props = {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onSubmit?: (v: string) => void;
  placeholder?: string;
  mask?: string;
  focus?: boolean;
  width?: number;
};

export const TextField: React.FC<Props> = ({
  label,
  value,
  onChange,
  onSubmit,
  placeholder,
  mask,
  focus = true,
  width = 24,
}) => (
  <Box flexDirection="row">
    <Box width={width}>
      <Text>{label}</Text>
    </Box>
    <Box>
      <Text color="cyan">{focus ? '▸ ' : '  '}</Text>
      <TextInput
        value={value}
        onChange={onChange}
        onSubmit={onSubmit}
        placeholder={placeholder}
        mask={mask}
        focus={focus}
      />
    </Box>
  </Box>
);
