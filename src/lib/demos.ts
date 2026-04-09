const DARK_CONFIG = {
  background: 'transparent',
  view: { stroke: null },
  axis: {
    labelColor: '#9a9590',
    titleColor: '#e8e4df',
    gridColor: '#2e333d',
    domainColor: '#2e333d',
  },
  legend: {
    labelColor: '#9a9590',
    titleColor: '#e8e4df',
  },
}

export const DEMO_CSV = `Month,Sales,Profit,Region,Category
Jan,12400,3200,North,Electronics
Feb,15600,4100,North,Electronics
Mar,11200,2800,South,Clothing
Apr,18900,5200,East,Electronics
May,14300,3600,West,Furniture
Jun,21000,6100,North,Electronics
Jul,16700,4400,South,Clothing
Aug,19200,5500,East,Electronics
Sep,13800,3100,West,Furniture
Oct,22500,6800,North,Electronics
Nov,17400,4700,South,Clothing
Dec,25100,7200,East,Electronics`

export const DEMO_NL_QUERIES = [
  'Show me a bar chart of sales by region',
  'Create a line chart showing sales trend over months',
  'Make a scatter plot of sales vs profit colored by category',
  'Show a stacked bar chart of sales by month, colored by category',
]

export const DEMO_VEGA_SPEC = {
  $schema: 'https://vega.github.io/schema/vega-lite/v5.json',
  description: 'Sales by Region',
  data: {
    values: [
      { Region: 'North', Sales: 75500 },
      { Region: 'South', Sales: 45300 },
      { Region: 'East', Sales: 60200 },
      { Region: 'West', Sales: 28100 },
    ],
  },
  mark: { type: 'bar', cornerRadiusTopLeft: 3, cornerRadiusTopRight: 3, color: '#d4943a' },
  encoding: {
    x: { field: 'Region', type: 'nominal', axis: { labelAngle: 0 } },
    y: { field: 'Sales', type: 'quantitative', axis: { format: ',.0f' } },
    tooltip: [
      { field: 'Region', type: 'nominal' },
      { field: 'Sales', type: 'quantitative', format: ',.0f' },
    ],
  },
  config: DARK_CONFIG,
}

export const DEMO_REPORT_SECTIONS = [
  {
    type: 'narrative' as const,
    content: `## Executive Summary\n\nThe dataset reveals strong seasonal patterns in sales performance across four regions. **North region leads** with $75,500 in total sales, driven primarily by Electronics. Key findings:\n\n- **Peak months**: October ($22,500) and December ($25,100) show highest sales\n- **Electronics dominates**: Contributing 62% of total revenue\n- **Profit margins**: Averaging 27.3% across all categories\n- **Growth trajectory**: Q4 shows 34% improvement over Q1`,
  },
  {
    type: 'chart' as const,
    spec: {
      $schema: 'https://vega.github.io/schema/vega-lite/v5.json',
      data: {
        values: [
          { Month: 'Jan', Sales: 12400 }, { Month: 'Feb', Sales: 15600 },
          { Month: 'Mar', Sales: 11200 }, { Month: 'Apr', Sales: 18900 },
          { Month: 'May', Sales: 14300 }, { Month: 'Jun', Sales: 21000 },
          { Month: 'Jul', Sales: 16700 }, { Month: 'Aug', Sales: 19200 },
          { Month: 'Sep', Sales: 13800 }, { Month: 'Oct', Sales: 22500 },
          { Month: 'Nov', Sales: 17400 }, { Month: 'Dec', Sales: 25100 },
        ],
      },
      mark: { type: 'line', point: true, color: '#4a9ead' },
      encoding: {
        x: { field: 'Month', type: 'ordinal', sort: null },
        y: { field: 'Sales', type: 'quantitative' },
      },
      config: DARK_CONFIG,
      title: 'Monthly Sales Trend',
    },
  },
  {
    type: 'narrative' as const,
    content: `### Regional Breakdown\n\nThe North region consistently outperforms other regions, particularly in Q4 where holiday-driven Electronics sales surge. The South region shows steady Clothing sales but lower overall volume. West region\'s Furniture category presents an opportunity for growth with targeted marketing.`,
  },
  {
    type: 'chart' as const,
    spec: {
      $schema: 'https://vega.github.io/schema/vega-lite/v5.json',
      data: {
        values: [
          { Region: 'North', Sales: 75500, Profit: 21300 },
          { Region: 'South', Sales: 45300, Profit: 11900 },
          { Region: 'East', Sales: 60200, Profit: 18900 },
          { Region: 'West', Sales: 28100, Profit: 6700 },
        ],
      },
      mark: { type: 'bar', cornerRadiusTopLeft: 3, cornerRadiusTopRight: 3 },
      encoding: {
        x: { field: 'Region', type: 'nominal', axis: { labelAngle: 0 } },
        y: { field: 'Sales', type: 'quantitative' },
        color: { value: '#d4943a' },
      },
      config: DARK_CONFIG,
      title: 'Total Sales by Region',
    },
  },
]
