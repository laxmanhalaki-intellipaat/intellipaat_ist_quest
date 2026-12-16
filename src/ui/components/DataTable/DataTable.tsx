import React, { useCallback, useState, type ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';
import { makeStyles } from '@theme';
import { Text } from '../../primitives/Text';

export type DataTableColumn<Row> = {
  key: string;
  title: string;
  /** flex: 1 by default; pass width for fixed numeric columns */
  width?: number;
  align?: 'left' | 'right' | 'center';
  /** Plain value (null → emptyCell) … */
  value?: (row: Row) => string | number | null | undefined;
  /** … or full custom cell */
  render?: (row: Row) => ReactNode;
  numeric?: boolean;
  /** screen-reader text for a value cell, e.g. "Unit 1: 45/50" */
  accessibilityLabel?: (row: Row) => string;
  /** value cells wrap at this width (fitContent) … */
  maxWidth?: number;
  /** … onto at most this many lines, then "…" (default 1; fitContent: unlimited) */
  numberOfLines?: number;
};

type Props<Row> = {
  columns: DataTableColumn<Row>[];
  rows: Row[];
  keyExtractor: (row: Row) => string;
  emptyCell?: string;
  /**
   * Every column as wide as its widest text (title or cell), nothing cut off;
   * the first column takes any spare width. Put it in a horizontal ScrollView
   * for when that's wider than the screen.
   */
  fitContent?: boolean;
  testID?: string;
};

const JUSTIFY: Record<
  NonNullable<DataTableColumn<unknown>['align']>,
  ViewStyle['justifyContent']
> = {
  left: 'flex-start',
  right: 'flex-end',
  center: 'center',
};

/** Header row (overline) + divided body rows. Used by Attendance and Marks. */
export function DataTable<Row>({
  columns,
  rows,
  keyExtractor,
  emptyCell = 'NA',
  fitContent = false,
  testID,
}: Props<Row>) {
  const styles = useStyles();
  // fitContent lays out column by column, so a row's cells only line up if
  // they share a height: every cell grows to the tallest one in its row
  const [rowHeights, setRowHeights] = useState<Record<string, number>>({});
  const measureRow = useCallback((key: string, height: number) => {
    setRowHeights(h => (height > (h[key] ?? 0) ? { ...h, [key]: height } : h));
  }, []);

  const renderCell = (c: DataTableColumn<Row>, row: Row) => {
    if (c.render) return c.render(row);
    const raw = c.value?.(row);
    const empty = raw === null || raw === undefined || raw === '';
    return (
      <Text
        variant={c.numeric ? 'numeric' : 'bodyLarge'}
        color={empty ? 'textMuted' : 'textBody'}
        accessibilityLabel={c.accessibilityLabel?.(row)}
        numberOfLines={c.numberOfLines ?? (fitContent ? undefined : 1)}
        style={c.maxWidth ? { maxWidth: c.maxWidth } : undefined}
      >
        {empty ? emptyCell : String(raw)}
      </Text>
    );
  };

  const align = (c: DataTableColumn<Row>): ViewStyle => ({
    justifyContent: JUSTIFY[c.align ?? 'left'],
  });

  const cellStyle = (c: DataTableColumn<Row>): ViewStyle => ({
    ...(c.width ? { width: c.width } : { flex: 1 }),
    justifyContent: JUSTIFY[c.align ?? 'left'],
  });

  if (fitContent) {
    // column by column, so each one sizes to its own content; rows line up
    // via rowHeights (a wrapped cell makes its whole row taller)
    return (
      <View testID={testID} accessibilityRole="list" style={styles.columns}>
        {columns.map((c, ci) => (
          <View key={c.key} style={ci === 0 && styles.firstColumn}>
            <View
              style={[
                styles.cell,
                ci > 0 && styles.gap,
                styles.header,
                align(c),
              ]}
            >
              <Text variant="overline">{c.title}</Text>
            </View>
            {rows.map((row, i) => {
              const key = keyExtractor(row);
              return (
                <View
                  key={key}
                  onLayout={e => measureRow(key, e.nativeEvent.layout.height)}
                  style={[
                    styles.cell,
                    ci > 0 && styles.gap,
                    styles.body,
                    i < rows.length - 1 && styles.divider,
                    align(c),
                    rowHeights[key] ? { minHeight: rowHeights[key] } : null,
                  ]}
                >
                  {renderCell(c, row)}
                </View>
              );
            })}
          </View>
        ))}
      </View>
    );
  }

  return (
    <View testID={testID} accessibilityRole="list">
      <View style={[styles.row, styles.header]}>
        {columns.map(c => (
          <View key={c.key} style={[styles.cell, cellStyle(c)]}>
            <Text variant="overline" numberOfLines={1}>
              {c.title}
            </Text>
          </View>
        ))}
      </View>
      {rows.map((row, i) => (
        <View
          key={keyExtractor(row)}
          style={[
            styles.row,
            styles.body,
            i < rows.length - 1 && styles.divider,
          ]}
          testID={testID ? `${testID}.row.${keyExtractor(row)}` : undefined}
        >
          {columns.map(c => (
            <View key={c.key} style={[styles.cell, cellStyle(c)]}>
              {renderCell(c, row)}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  row: { flexDirection: 'row', alignItems: 'center' },
  header: {
    paddingBottom: t.space.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: t.colors.border,
  },
  body: { minHeight: t.layout.rowHeight, paddingVertical: t.space.sm },
  divider: { borderBottomWidth: 1, borderBottomColor: t.colors.divider },
  cell: { flexDirection: 'row', alignItems: 'center' },
  // fitContent: columns side by side; the gap sits inside the cells so the
  // row dividers stay continuous
  columns: { flexDirection: 'row', flexGrow: 1 },
  firstColumn: { flexGrow: 1 },
  gap: { paddingLeft: t.space.xl },
}));
