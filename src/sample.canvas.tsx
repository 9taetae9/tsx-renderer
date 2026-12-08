import {
  BarChart,
  Button,
  Callout,
  Card,
  CardBody,
  CardHeader,
  Divider,
  Grid,
  H1,
  H2,
  Pill,
  Row,
  Stack,
  Stat,
  Table,
  Text,
  useHostTheme,
  useState,
} from "cursor/canvas";

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const WEEK_P95 = [182, 196, 210, 188, 240, 174, 169];
const MONTH = ["Week 1", "Week 2", "Week 3", "Week 4"];
const MONTH_P95 = [176, 188, 201, 194];

export default function SampleCanvas() {
  const theme = useHostTheme();
  const [range, setRange] = useState<"7d" | "30d">("7d");
  const [open, setOpen] = useState(false);
  const categories = range === "7d" ? WEEK : MONTH;
  const latency = range === "7d" ? WEEK_P95 : MONTH_P95;

  return (
    <Stack gap={20}>
      <Row align="center" justify="space-between" wrap gap={12}>
        <Stack gap={4}>
          <H1>Weekly API latency</H1>
          <Text tone="secondary" size="small">
            Host theme {theme.kind}. The accent color comes from useHostTheme.
          </Text>
        </Stack>
        <Row gap={8} align="center">
          <Pill active={range === "7d"} onClick={() => setRange("7d")}>
            7 days
          </Pill>
          <Pill active={range === "30d"} onClick={() => setRange("30d")}>
            4 weeks
          </Pill>
        </Row>
      </Row>

      <Grid columns={3} gap={16}>
        <Stat value="194 ms" label="Average p95" />
        <Stat value="240 ms" label="Peak p95" tone="warning" />
        <Stat value="0.4%" label="Error rate" tone="success" />
      </Grid>

      <Stack gap={8}>
        <H2>Endpoint p95 latency</H2>
        <BarChart
          categories={categories}
          series={[{ name: "p95 latency", data: latency }]}
          valueSuffix=" ms"
          height={220}
          referenceLines={[{ value: 200, label: "Budget", tone: "warning" }]}
        />
        <Text size="small" tone="tertiary">
          Source: built-in sample · {range === "7d" ? "last 7 days" : "last 4 weeks"} · ms
        </Text>
      </Stack>

      <Stack gap={8}>
        <H2>Service status</H2>
        <Table
          headers={["Service", "Status", "RPS"]}
          columnAlign={["left", "left", "right"]}
          rowTone={["success", "warning", "info"]}
          rows={[
            ["api-gateway", "Steady", "3.2k"],
            ["workers", "Busy", "8.1k"],
            ["billing", "Maintenance", "0.4k"],
          ]}
        />
      </Stack>

      <Card>
        <CardHeader trailing="gateway">api-gateway</CardHeader>
        <CardBody>
          <Text>This card checks the host theme editor background and accent text.</Text>
          <Divider />
          <div
            style={{
              marginTop: 12,
              padding: 10,
              background: theme.bg.editor,
              color: theme.text.primary,
              border: `1px solid ${theme.stroke.tertiary}`,
              borderRadius: theme.radius.md,
            }}
          >
            <span style={{ color: theme.accent.primary }}>accent {theme.accent.primary}</span>
          </div>
          <Row gap={8} style={{ marginTop: 12 }}>
            <Button variant="secondary" onClick={() => setOpen((value) => !value)}>
              {open ? "Close note" : "Open note"}
            </Button>
          </Row>
        </CardBody>
      </Card>

      {open ? (
        <Callout tone="info" title="Sample canvas">
          Opening another .canvas.tsx file replaces this view.
        </Callout>
      ) : null}
    </Stack>
  );
}
