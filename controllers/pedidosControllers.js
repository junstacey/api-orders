// Array de pedidos 
import {supabase} from '../supabaseClient.js'

async function calcularTotalPedido(items) {
if (!Array.isArray(items) || items.length === 0) {
const err = new Error("El campo item debe ser un arreglo con al menos un producto");
err.status = 400;
throw err;
}

const esValido = items.every(
(product) =>
product &&
typeof product.nombre === "string" &&
product.nombre.trim() !== "" &&
Number.isInteger(product.cantidad) &&
product.cantidad > 0
);

if (!esValido) {
const err = new Error("Cada producto debe tener un nombre válido y una cantidad entera mayor a 0");
err.status = 400;
throw err;
}

const itemsNormalizados = items.map((product) => ({
nombre: product.nombre.trim().toLowerCase(),
cantidad: product.cantidad,
}));

const nombresUnicos = [...new Set(itemsNormalizados.map((p) => p.nombre))];

const { data: productos, error } = await supabase
.from("productos")
.select("nombre, precio")
.in("nombre", nombresUnicos);

if (error) throw error;

if (!productos || productos.length !== nombresUnicos.length) {
const err = new Error("Uno o más productos no existen en el menú");
err.status = 400;
throw err;
}

const itemsDetallados = itemsNormalizados.map((item) => {
    const productoDB = productos.find((p) => p.nombre === item.nombre);
    return { 
        nombre: item.nombre,
        precio: productoDB.precio,
        cantidad: item.cantidad,
        subtotal: productoDB.precio * item.cantidad,
    };
});

const total = itemsDetallados.reduce((acc, item) => acc + item.subtotal, 0);

return { itemsNormalizados: itemsDetallados, total };
}

// Recibir todos los pedidos
export const getPedidos = async (req, res) => {
try {
const { data, error } = await supabase
.from("pedidos")
.select("*");

if (error) throw error;

res.json(data);
} catch (error) {
res.status(500).json({ errors: "Error interno del servidor" });
}
};

// Recibir los pedidos pendientes
export const getPedidosPendientes = async (req, res) => {
try {
const { data, error } = await supabase
.from("pedidos")
.select("*")
.eq("estado", "pendiente");

if (error) throw error;

res.json(data);
} catch (error) {
res.status(500).json({ errors: "Error interno del servidor" });
}
};

// Recibir los pedidos terminados
export const getPedidosCompletados = async (req, res) => {
try {
const { data, error } = await supabase
.from("pedidos")
.select("*")
.eq("estado", "completado");

if (error) throw error;

res.json(data);
} catch (error) {
res.status(500).json({ errors: "Error interno del servidor" });
}
};

// Recuperar un pedido por su ID
export const getPedidoId = async (req, res) => {
try {
const { id } = req.params;

const { data, error } = await supabase
.from("pedidos")
.select()
.eq("id", id)
.maybeSingle();

if (error) throw error;

if (!data) {
return res.status(404).json({ errors: "Pedido no encontrado" });
}

res.json(data);
} catch (error) {
res.status(500).json({ errors: "Error interno del servidor" });
}
};
// Crear y actualizar pedidos (Post, Put)
// POST /pedidos
export const createPedidos = async (req, res) => {
try {
const { cliente, item } = req.body;
if (!cliente?.trim()) {
return res.status(400).json({ error: "El nombre del cliente es obligatorio" });
}

const { itemsNormalizados, total } = await calcularTotalPedido(item);

const { data, error } = await supabase
.from("pedidos")
.insert([{ cliente: cliente.trim(), item: itemsNormalizados, total }])
.select()
.single();

if (error) throw error;

res.status(201).json({ message: "Pedido creado con éxito", pedido: data });
} catch (error) {
res.status(error.status || 500).json({ error: error.message });
}
};

// PUT /pedidos/:id
export const updatePedidoId = async (req, res) => {
try {
const { id } = req.params;
const { cliente, item, estado } = req.body;

const datosActualizar = {};
if (cliente !== undefined) datosActualizar.cliente = cliente.trim();
if (estado !== undefined) datosActualizar.estado = estado;

if (item !== undefined) {
const { itemsNormalizados, total } = await calcularTotalPedido(item);
datosActualizar.item = itemsNormalizados;
datosActualizar.total = total;
}

const { data, error } = await supabase
.from("pedidos")
.update(datosActualizar)
.eq("id", id)
.select()
.maybeSingle();

if (error) throw error;
if (!data) {
return res.status(404).json({ error: "Pedido no encontrado" });
}

res.json({ message: "Pedido actualizado", pedido: data });
} catch (error) {
res.status(error.status || 500).json({ error: error.message });
}
};

// Modificar el estado de un pedido por ID
export const updateEstadoPedidoId = async (req, res) => {
try {
const { id } = req.params;

const { data, error } = await supabase
.from("pedidos")
.update({ estado: "completado" })
.eq("id", id)
.select()
.maybeSingle();

if (error) throw error;

if (!data) {
return res.status(404).json({ errors: "Pedido no encontrado" });
}

res.status(200).json({ message: "Estado del pedido actualizado", pedido: data });
} catch (error) {
res.status(500).json({ errors: "Error interno del servidor" });
}
};

// Eliminar un pedido por id
export const deletePedidoId = async (req, res) => {
try {
const { id } = req.params;

const { data, error } = await supabase
.from("pedidos")
.delete()
.eq("id", id)
.select()
.maybeSingle();

if (error) throw error;

if (!data) {
return res.status(404).json({ errors: "Pedido no encontrado" });
}

res.status(200).json({ message: "Pedido eliminado" });
} catch (error) {
res.status(500).json({ errors: "Error interno del servidor" });
}
};