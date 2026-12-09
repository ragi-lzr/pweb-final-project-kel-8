// Person D — controller dashboard.
// Query filter bersama semua endpoint: ?from=YYYY-MM-DD&to=YYYY-MM-DD&categoryId=
import * as dashboardService from './dashboard.service.js';
import { HttpError } from '../../lib/http.js';

// Membaca filter dari query string; jika tidak valid → 400 dengan daftar errors
function readFilter(req) {
  const { filter, errors } = dashboardService.parseFilter(req.query);
  if (errors.length > 0) {
    throw new HttpError(400, 'Filter dashboard tidak valid', errors);
  }
  return filter;
}

export async function summary(req, res) {
  res.json(await dashboardService.getSummary(readFilter(req)));
}

export async function statusDistribution(req, res) {
  res.json(await dashboardService.getStatusDistribution(readFilter(req)));
}

export async function topProducts(req, res) {
  const filter = readFilter(req);
  // ?limit= antara 1 dan 20, default 5
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 5, 1), 20);
  res.json(await dashboardService.getTopProducts(filter, limit));
}

export async function sales(req, res) {
  const filter = readFilter(req);
  const groupBy = req.query.groupBy ?? 'day';
  if (!['day', 'month'].includes(groupBy)) {
    throw new HttpError(400, 'Filter dashboard tidak valid', [
      { field: 'groupBy', message: 'groupBy harus day atau month' },
    ]);
  }
  res.json(await dashboardService.getSales(filter, groupBy));
}

export async function byCategory(req, res) {
  res.json(await dashboardService.getByCategory(readFilter(req)));
}
