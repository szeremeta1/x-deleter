import React from 'react';
import SelectInput from 'ink-select-input';

type Item<V extends string> = { label: string; value: V };

type Props<V extends string> = {
  items: Item<V>[];
  onSelect: (value: V) => void;
  isFocused?: boolean;
  initialIndex?: number;
};

export const Menu = <V extends string>({ items, onSelect, isFocused = true, initialIndex = 0 }: Props<V>): React.JSX.Element => (
  <SelectInput
    items={items}
    isFocused={isFocused}
    initialIndex={initialIndex}
    onSelect={(item) => onSelect(item.value)}
  />
);
