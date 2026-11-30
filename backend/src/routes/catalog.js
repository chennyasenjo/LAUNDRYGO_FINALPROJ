import { Router } from 'express';
import { getPool, sql } from '../db.js';

const router = Router();

router.get('/services', async (_req, res, next) => {
  try {
    const result = await (await getPool()).request().query(`SELECT ServiceId AS id,Code AS code,Name AS name,Description AS description,
      PricePerKg AS pricePerKg,TurnaroundHours AS turnaroundHours FROM dbo.Services WHERE IsActive=1 ORDER BY ServiceId`);
    res.json(result.recordset);
  } catch (error) { next(error); }
});

router.get('/add-ons', async (_req, res, next) => {
  try {
    const result = await (await getPool()).request().query(`SELECT AddOnId AS id,Code AS code,Name AS name,PricePerLoad AS pricePerLoad
      FROM dbo.AddOns WHERE IsActive=1 ORDER BY AddOnId`);
    res.json(result.recordset);
  } catch (error) { next(error); }
});

export default router;
