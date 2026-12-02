import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCsvContent,
  computeFormandoSummaries,
  computeStats,
  extractYears,
  filterVisitas,
  formatDatePt,
  generateVisitCode,
  sha256Hex,
  validateTurmaForBlueprint,
  validateVisitaForBlueprint,
} from './visitas';
import { SEED_TURMAS, SEED_UTILIZADORES, SEED_VISITAS } from '../data/seedData';

test('all 16 migrated SQL visitas satisfy blueprint validation', () => {
  assert.equal(SEED_VISITAS.length, 16);
  for (const v of SEED_VISITAS) {
    assert.equal(validateVisitaForBlueprint(v), null, `Visita ${v.codigo} failed validation`);
  }
});

test('all 3 migrated SQL turmas satisfy blueprint validation', () => {
  assert.equal(SEED_TURMAS.length, 3);
  for (const t of SEED_TURMAS) {
    assert.equal(validateTurmaForBlueprint(t), null, `Turma ${t.nome} failed validation`);
  }
});

test('formatDatePt formats ISO date to dd/mm/yyyy', () => {
  assert.equal(formatDatePt('2026-05-12'), '12/05/2026');
  assert.equal(formatDatePt(''), '-');
});

test('generateVisitCode creates valid VIS-XXXX codes and avoids collisions', () => {
  const existing = new Set(SEED_VISITAS.map((v) => v.codigo));
  for (let i = 0; i < 20; i++) {
    const code = generateVisitCode(existing);
    assert.match(code, /^VIS-[A-Z0-9]{4}$/);
    assert.equal(existing.has(code), false);
    existing.add(code);
  }
});

test('computeStats matches original SQL totals (16 visits, 24.0h, 12 Excelente, 4 Muito Bom)', () => {
  const stats = computeStats(SEED_VISITAS);
  assert.equal(stats.total, 16);
  assert.equal(stats.comprovadas, 16);
  assert.equal(stats.pendentes, 0);
  assert.equal(stats.formandosCount, 16);
  assert.equal(stats.totalHoras, 24);
  assert.equal(stats.horasComprovadas, 24);
  assert.equal(stats.ratingCounts.Excelente, 12);
  assert.equal(stats.ratingCounts['Muito Bom'], 4);
  assert.equal(stats.ratingTotal, 16);
});

test('filterVisitas filters accurately by turma, month, and year', () => {
  const turma1 = filterVisitas(SEED_VISITAS, { mes: '', ano: '', turma: 'Turma 1' });
  assert.equal(turma1.length, 5);

  const turma2 = filterVisitas(SEED_VISITAS, { mes: '', ano: '', turma: 'Turma 2' });
  assert.equal(turma2.length, 11);

  const maio2026 = filterVisitas(SEED_VISITAS, { mes: '05', ano: '2026', turma: '' });
  assert.equal(maio2026.length, 9);

  assert.deepEqual(extractYears(SEED_VISITAS), ['2026']);
});

test('computeFormandoSummaries produces 16 unique sorted formandos', () => {
  const summaries = computeFormandoSummaries(SEED_VISITAS);
  assert.equal(summaries.length, 16);
  assert.equal(summaries[0].nome, 'Carla Farinha');
  assert.equal(summaries[0].total, 1);
  assert.equal(summaries[0].comprovadas, 1);
});

test('buildCsvContent includes UTF-8 BOM and all 16 rows', () => {
  const csv = buildCsvContent(SEED_VISITAS);
  assert.equal(csv.startsWith('\ufeff'), true);
  const lines = csv.split('\n');
  assert.equal(lines.length, 17);
  assert.ok(lines[0].includes('Data,Hora,Escola,Formando,Turma,Estado,Classificacao,Feedback,Data Avaliacao'));
});

test('sha256Hex produces deterministic 64-char hex hashes for utilizadores', async () => {
  assert.equal(SEED_UTILIZADORES.length, 2);
  const hash1 = await sha256Hex('formacaoia*2026');
  const hash2 = await sha256Hex('Coordenador*2026');
  assert.match(hash1, /^[a-f0-9]{64}$/);
  assert.match(hash2, /^[a-f0-9]{64}$/);
  assert.notEqual(hash1, hash2);
});
