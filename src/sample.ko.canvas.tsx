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

const WEEK = ["월", "화", "수", "목", "금", "토", "일"];
const WEEK_P95 = [182, 196, 210, 188, 240, 174, 169];
const MONTH = ["1주", "2주", "3주", "4주"];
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
          <H1>API 지연 주간 보고</H1>
          <Text tone="secondary" size="small">
            호스트 테마 {theme.kind}. 강조색은 useHostTheme 토큰입니다.
          </Text>
        </Stack>
        <Row gap={8} align="center">
          <Pill active={range === "7d"} onClick={() => setRange("7d")}>
            7일
          </Pill>
          <Pill active={range === "30d"} onClick={() => setRange("30d")}>
            4주
          </Pill>
        </Row>
      </Row>

      <Grid columns={3} gap={16}>
        <Stat value="194 ms" label="평균 p95" />
        <Stat value="240 ms" label="최대 p95" tone="warning" />
        <Stat value="0.4%" label="오류율" tone="success" />
      </Grid>

      <Stack gap={8}>
        <H2>엔드포인트 p95 지연</H2>
        <BarChart
          categories={categories}
          series={[{ name: "p95 지연", data: latency }]}
          valueSuffix=" ms"
          height={220}
          referenceLines={[{ value: 200, label: "예산", tone: "warning" }]}
        />
        <Text size="small" tone="tertiary">
          출처: 내장 샘플 · {range === "7d" ? "최근 7일" : "최근 4주"} · 단위 ms
        </Text>
      </Stack>

      <Stack gap={8}>
        <H2>서비스 상태</H2>
        <Table
          headers={["서비스", "상태", "RPS"]}
          columnAlign={["left", "left", "right"]}
          rowTone={["success", "warning", "info"]}
          rows={[
            ["api-gateway", "안정", "3.2k"],
            ["workers", "부하", "8.1k"],
            ["billing", "점검", "0.4k"],
          ]}
        />
      </Stack>

      <Card>
        <CardHeader trailing="gateway">api-gateway</CardHeader>
        <CardBody>
          <Text>이 카드는 호스트 테마의 editor 배경과 accent 글자를 확인합니다.</Text>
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
              {open ? "메모 닫기" : "메모 열기"}
            </Button>
          </Row>
        </CardBody>
      </Card>

      {open ? (
        <Callout tone="info" title="샘플 캔버스">
          다른 .canvas.tsx 파일을 열면 이 화면이 바뀝니다.
        </Callout>
      ) : null}
    </Stack>
  );
}
