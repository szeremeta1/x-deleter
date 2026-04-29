import React from 'react';
import { Box, Text, useInput } from 'ink';
import { AppShell } from '../components/AppShell.js';
import { CheckboxList } from '../components/Checkbox.js';
import { TextField } from '../components/TextField.js';
import { useApp } from '../store/state.js';
import type { FilterCriteria, MediaFilter, TweetType, WordMatchMode } from '../filters/types.js';
import { PROFANITY_PRESET } from '../filters/types.js';
import { filterTweets } from '../filters/apply.js';
import { fmtList, parseDate, parseList } from '../utils/format.js';

type Section =
  | 'types'
  | 'wordsAny'
  | 'wordsAll'
  | 'wordsNone'
  | 'wordOpts'
  | 'dateAfter'
  | 'dateBefore'
  | 'maxLikes'
  | 'maxRetweets'
  | 'media'
  | 'continue';

const SECTIONS: Section[] = [
  'types',
  'wordsAny',
  'wordsAll',
  'wordsNone',
  'wordOpts',
  'dateAfter',
  'dateBefore',
  'maxLikes',
  'maxRetweets',
  'media',
  'continue',
];

const TYPE_OPTIONS: Array<{ label: string; value: TweetType }> = [
  { label: 'Original posts', value: 'original' },
  { label: 'Replies', value: 'reply' },
  { label: 'Retweets / reposts', value: 'retweet' },
  { label: 'Quote tweets', value: 'quote' },
];

const MEDIA_OPTIONS: Array<{ label: string; value: MediaFilter }> = [
  { label: 'Any (default)', value: 'any' },
  { label: 'Photos only', value: 'photosOnly' },
  { label: 'Videos only', value: 'videosOnly' },
  { label: 'No media', value: 'noMedia' },
];

const WORD_MODES: WordMatchMode[] = ['plain', 'wholeWord', 'regex'];

export const Filters: React.FC = () => {
  const setScreen = useApp((s) => s.setScreen);
  const tweets = useApp((s) => s.tweets);
  const criteria = useApp((s) => s.criteria);
  const setCriteria = useApp((s) => s.setCriteria);

  const [section, setSection] = React.useState<Section>('types');

  const update = (patch: Partial<FilterCriteria>) => setCriteria({ ...criteria, ...patch });

  useInput((input, key) => {
    if (key.tab) {
      const idx = SECTIONS.indexOf(section);
      const next = SECTIONS[(idx + 1) % SECTIONS.length];
      if (next) setSection(next);
    } else if (key.shift && key.tab) {
      const idx = SECTIONS.indexOf(section);
      const prev = SECTIONS[(idx - 1 + SECTIONS.length) % SECTIONS.length];
      if (prev) setSection(prev);
    } else if (input === 'p' && section === 'wordsNone') {
      update({ words: { ...criteria.words, doesNotContain: PROFANITY_PRESET } });
    } else if (input === 'm' && section === 'wordOpts') {
      const idx = WORD_MODES.indexOf(criteria.words.mode);
      const next = WORD_MODES[(idx + 1) % WORD_MODES.length] ?? 'plain';
      update({ words: { ...criteria.words, mode: next } });
    } else if (input === 'c' && section === 'wordOpts') {
      update({ words: { ...criteria.words, caseSensitive: !criteria.words.caseSensitive } });
    } else if (key.return && section === 'continue') {
      setScreen('preview');
    }
  });

  const matchCount = React.useMemo(() => filterTweets(tweets, criteria).length, [tweets, criteria]);

  return (
    <AppShell step="Filters" hints="tab to switch section · enter on Continue · p=preset · m=mode · c=case">
      <Box flexDirection="column">
        <Box>
          <Text>Loaded <Text bold>{tweets.length.toLocaleString()}</Text> tweets · </Text>
          <Text>matches: <Text bold color="red">{matchCount.toLocaleString()}</Text></Text>
        </Box>

        <Box marginTop={1} flexDirection="column">
          <Text bold color={section === 'types' ? 'cyan' : undefined}>Post types {section === 'types' && '(active)'}</Text>
          {section === 'types' ? (
            <CheckboxList
              options={TYPE_OPTIONS}
              selected={new Set(criteria.types)}
              onChange={(s) => update({ types: Array.from(s) as TweetType[] })}
              isFocused={section === 'types'}
            />
          ) : (
            <Text dimColor>  {criteria.types.join(', ') || 'none selected'}</Text>
          )}
        </Box>

        <Box marginTop={1} flexDirection="column">
          <Text bold color={section === 'wordsAny' ? 'cyan' : undefined}>Words / phrases — contains ANY {section === 'wordsAny' && '(active)'}</Text>
          {section === 'wordsAny' ? (
            <TextField
              label="comma-separated:"
              value={fmtList(criteria.words.containsAny)}
              onChange={(v) => update({ words: { ...criteria.words, containsAny: parseList(v) } })}
              focus
            />
          ) : (
            <Text dimColor>  {fmtList(criteria.words.containsAny) || '(none)'}</Text>
          )}
        </Box>

        <Box marginTop={1} flexDirection="column">
          <Text bold color={section === 'wordsAll' ? 'cyan' : undefined}>Words — contains ALL {section === 'wordsAll' && '(active)'}</Text>
          {section === 'wordsAll' ? (
            <TextField
              label="comma-separated:"
              value={fmtList(criteria.words.containsAll)}
              onChange={(v) => update({ words: { ...criteria.words, containsAll: parseList(v) } })}
              focus
            />
          ) : (
            <Text dimColor>  {fmtList(criteria.words.containsAll) || '(none)'}</Text>
          )}
        </Box>

        <Box marginTop={1} flexDirection="column">
          <Text bold color={section === 'wordsNone' ? 'cyan' : undefined}>Words — does NOT contain {section === 'wordsNone' && '(active, press p for profanity preset)'}</Text>
          {section === 'wordsNone' ? (
            <TextField
              label="comma-separated:"
              value={fmtList(criteria.words.doesNotContain)}
              onChange={(v) => update({ words: { ...criteria.words, doesNotContain: parseList(v) } })}
              focus
            />
          ) : (
            <Text dimColor>  {fmtList(criteria.words.doesNotContain) || '(none)'}</Text>
          )}
        </Box>

        <Box marginTop={1} flexDirection="column">
          <Text bold color={section === 'wordOpts' ? 'cyan' : undefined}>Word options {section === 'wordOpts' && '(m=mode · c=case)'}</Text>
          <Text dimColor>  mode: <Text bold>{criteria.words.mode}</Text> · case-sensitive: <Text bold>{criteria.words.caseSensitive ? 'on' : 'off'}</Text></Text>
        </Box>

        <Box marginTop={1} flexDirection="column">
          <Text bold color={section === 'dateAfter' ? 'cyan' : undefined}>Date — posted AFTER {section === 'dateAfter' && '(active)'}</Text>
          {section === 'dateAfter' ? (
            <TextField
              label="YYYY-MM-DD:"
              value={criteria.dates.after?.toISOString().slice(0, 10) ?? ''}
              onChange={(v) => update({ dates: { ...criteria.dates, after: parseDate(v) } })}
              focus
            />
          ) : (
            <Text dimColor>  {criteria.dates.after?.toISOString().slice(0, 10) ?? '(any)'}</Text>
          )}
        </Box>

        <Box marginTop={1} flexDirection="column">
          <Text bold color={section === 'dateBefore' ? 'cyan' : undefined}>Date — posted BEFORE {section === 'dateBefore' && '(active)'}</Text>
          {section === 'dateBefore' ? (
            <TextField
              label="YYYY-MM-DD:"
              value={criteria.dates.before?.toISOString().slice(0, 10) ?? ''}
              onChange={(v) => update({ dates: { ...criteria.dates, before: parseDate(v) } })}
              focus
            />
          ) : (
            <Text dimColor>  {criteria.dates.before?.toISOString().slice(0, 10) ?? '(any)'}</Text>
          )}
        </Box>

        <Box marginTop={1} flexDirection="column">
          <Text bold color={section === 'maxLikes' ? 'cyan' : undefined}>Engagement — max likes {section === 'maxLikes' && '(active)'}</Text>
          {section === 'maxLikes' ? (
            <TextField
              label="number (blank=any):"
              value={criteria.engagement.maxLikes?.toString() ?? ''}
              onChange={(v) => update({
                engagement: { ...criteria.engagement, maxLikes: v === '' ? undefined : parseInt(v, 10) },
              })}
              focus
            />
          ) : (
            <Text dimColor>  {criteria.engagement.maxLikes?.toString() ?? '(any)'}</Text>
          )}
        </Box>

        <Box marginTop={1} flexDirection="column">
          <Text bold color={section === 'maxRetweets' ? 'cyan' : undefined}>Engagement — max retweets {section === 'maxRetweets' && '(active)'}</Text>
          {section === 'maxRetweets' ? (
            <TextField
              label="number (blank=any):"
              value={criteria.engagement.maxRetweets?.toString() ?? ''}
              onChange={(v) => update({
                engagement: { ...criteria.engagement, maxRetweets: v === '' ? undefined : parseInt(v, 10) },
              })}
              focus
            />
          ) : (
            <Text dimColor>  {criteria.engagement.maxRetweets?.toString() ?? '(any)'}</Text>
          )}
        </Box>

        <Box marginTop={1} flexDirection="column">
          <Text bold color={section === 'media' ? 'cyan' : undefined}>Media {section === 'media' && '(active)'}</Text>
          {section === 'media' ? (
            <CheckboxList
              options={MEDIA_OPTIONS}
              selected={new Set([criteria.media])}
              onChange={(s) => {
                const v = Array.from(s)[0];
                if (v) update({ media: v });
              }}
              isFocused
            />
          ) : (
            <Text dimColor>  {criteria.media}</Text>
          )}
        </Box>

        <Box marginTop={1}>
          <Text color={section === 'continue' ? 'green' : undefined}>
            {section === 'continue' ? '▸ ' : '  '}
            <Text bold>Continue to preview ({matchCount.toLocaleString()} matches)</Text>
          </Text>
        </Box>
      </Box>
    </AppShell>
  );
};
