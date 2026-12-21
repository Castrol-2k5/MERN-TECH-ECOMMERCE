import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import autocannon from 'autocannon';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

const MAX_AVG_MS = Number(process.env.PERF_MAX_AVG_MS || 200);
const DURATION_SEC = Number(process.env.PERF_DURATION_SEC || 5);
const CONNECTIONS = Number(process.env.PERF_CONNECTIONS || 20);

function runAutocannon(url, title) {
  return new Promise((resolve, reject) => {
    const instance = autocannon(
      {
        url,
        connections: CONNECTIONS,
        duration: DURATION_SEC,
        pipelining: 1,
      },
      (err, result) => {
        if (err) return reject(err);
        return resolve({ title, url, result });
      }
    );
    autocannon.track(instance, { renderProgressBar: false });
  });
}

async function main() {
  let baseUrl = process.env.PERF_BASE_URL || '';
  let replSet = null;
  let server = null;

  try {
    if (!baseUrl) {
      replSet = await MongoMemoryReplSet.create({
        binary: { version: process.env.MONGOMS_VERSION || '8.2.6' },
        replSet: { count: 1 },
      });
      process.env.MONGODB_URI = replSet.getUri('techone_perf');
      process.env.NODE_ENV = 'test';

      const { default: app } = await import('../../src/app.js');
      const { seedDatabase } = await import('../../src/scripts/seed.js');
      await seedDatabase({ connect: true, disconnect: false });

      server = http.createServer(app);
      await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      console.log(`[Perf] Đã khởi chạy server benchmark độc lập tại ${baseUrl}`);
    }

    const targets = [
      { title: 'Health Check', path: '/api/v1/health' },
      { title: 'Danh sách Sản phẩm', path: '/api/v1/products?limit=12' },
      { title: 'Danh mục & Dynamic Schema', path: '/api/v1/categories' },
      { title: 'Danh sách Chi nhánh', path: '/api/v1/branches' },
    ];

    const summary = [];
    let hasFailure = false;

    for (const target of targets) {
      const { result } = await runAutocannon(`${baseUrl}${target.path}`, target.title);
      const avgLatency = Number(result.latency.average.toFixed(2));
      const p95Latency = Number((result.latency.p97_5 ?? result.latency.p99 ?? avgLatency).toFixed(2));
      const rps = Number(result.requests.average.toFixed(2));
      const errors = result.errors || 0;
      const non2xx = result.non2xx || 0;
      const passed = errors === 0 && non2xx === 0 && avgLatency <= MAX_AVG_MS;

      if (!passed) hasFailure = true;

      summary.push({
        endpoint: target.path,
        title: target.title,
        connections: CONNECTIONS,
        durationSec: DURATION_SEC,
        requestsPerSec: rps,
        avgLatencyMs: avgLatency,
        p97_5LatencyMs: p95Latency,
        errors,
        non2xx,
        passed,
      });
    }

    console.log('\n=== BÁO CÁO HIỆU NĂNG (AUTOCANNON KPI BENCHMARK) ===');
    console.table(summary);

    const outDir = path.resolve('coverage');
    fs.mkdirSync(outDir, { recursive: true });
    const reportPath = path.join(outDir, 'perf-report.json');
    fs.writeFileSync(
      reportPath,
      JSON.stringify(
        {
          generatedAt: new Date().toISOString(),
          thresholdAvgMs: MAX_AVG_MS,
          connections: CONNECTIONS,
          durationSec: DURATION_SEC,
          allPassed: !hasFailure,
          results: summary,
        },
        null,
        2
      )
    );
    console.log(`[Perf] Đã lưu báo cáo tại: ${reportPath}`);

    if (hasFailure) {
      console.error(`[Perf] FAILED: Có endpoint vượt ngưỡng ${MAX_AVG_MS}ms hoặc phát sinh lỗi HTTP.`);
      process.exitCode = 1;
    }
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    if (replSet) {
      await replSet.stop();
    }
  }
}

main().catch((err) => {
  console.error('[Perf] Lỗi chạy benchmark:', err);
  process.exit(1);
});
