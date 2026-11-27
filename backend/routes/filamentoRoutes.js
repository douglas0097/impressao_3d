import express from 'express';
import { getFilamentos, getFilamentosAlertas, createFilamento, updateFilamento, deleteFilamento } from '../controllers/filamentoController.js';

const router = express.Router();

router.get('/', getFilamentos);
router.get('/alertas', getFilamentosAlertas);
router.post('/', createFilamento);
router.put('/:id', updateFilamento);
router.delete('/:id', deleteFilamento);

export default router;
