import {Router} from 'express';

import {checkRole} from '../controllers/authControllers.js';

import {
    getPedidos,
    getPedidosPendientes,
    getPedidosCompletados,
    getPedidoId,
    createPedidos,
    updateEstadoPedidoId,
    updatePedidoId,
    deletePedidoId
} from '../controllers/pedidosControllers.js'

const router = Router ();

router.get('/', getPedidos);
router.get('/pendientes', getPedidosPendientes);
router.get('/completados', getPedidosCompletados);
router.get('/:id',getPedidoId);
router.post('/', createPedidos);
router.patch('/:id', checkRole(['admin', 'empleado']), updateEstadoPedidoId);
router.put('/:id',  checkRole(['admin', 'empleado']), updatePedidoId );
router.delete('/:id', checkRole(['admin']), deletePedidoId);

export default router;

