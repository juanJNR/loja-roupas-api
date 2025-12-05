import { PrismaClient } from "@prisma/client"
import { Router } from "express"
import { z } from 'zod'

const prisma = new PrismaClient()
const router = Router()

const compraSchema = z.object({
    clienteId: z.string(),
    produtoId: z.number(),
    quantidade: z.number().int().positive(),
    tamanho: z.string().optional(),
    cor: z.string().optional(),
    valorTotal: z.number()
})

router.get("/", async (req, res) => {
    try {
        const compras = await prisma.compra.findMany({
            include: {
                cliente: true,
                produto: {
                    include: {
                        marca: true
                    }
                }
            },
            orderBy: { id: 'desc' }
        })
        res.status(200).json(compras)
    } catch (error) {
        res.status(400).json(error)
    }
})

router.post("/", async (req, res) => {
    console.log('=== RECEBENDO COMPRA ===')
    console.log('Body:', req.body)
    
    const valida = compraSchema.safeParse(req.body)
    if (!valida.success) {
        console.log('❌ Erro de validação:', valida.error)
        res.status(400).json({ erro: valida.error })
        return
    }

    const { clienteId, produtoId, quantidade, tamanho, cor, valorTotal } = valida.data

    console.log('✅ Dados validados:', { clienteId, produtoId, quantidade, tamanho, cor, valorTotal })

    try {
        const compra = await prisma.compra.create({
            data: {
                clienteId,
                produtoId,
                quantidade,
                tamanho,
                cor,
                valorTotal,
                status: "processando"
            }
        })

        console.log('✅ Compra criada:', compra.id)

        // Atualizar estoque
        await prisma.produto.update({
            where: { id: produtoId },
            data: {
                estoque: {
                    decrement: quantidade
                }
            }
        })

        console.log('✅ Estoque atualizado')

        res.status(201).json(compra)
    } catch (error: any) {
        console.error('❌ Erro ao criar compra:', error)
        res.status(400).json({ erro: error.message })
    }
})

router.get("/:clienteId", async (req, res) => {
    const { clienteId } = req.params
    try {
        const compras = await prisma.compra.findMany({
            where: { clienteId },
            include: {
                produto: {
                    include: {
                        marca: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        })
        res.status(200).json(compras)
    } catch (error) {
        res.status(400).json(error)
    }
})

router.patch("/:id/status", async (req, res) => {
    const { id } = req.params
    const { status } = req.body

    if (!status) {
        res.status(400).json({ "erro": "Informe o status da compra" })
        return
    }

    try {
        const compra = await prisma.compra.update({
            where: { id: Number(id) },
            data: { status }
        })
        res.status(200).json(compra)
    } catch (error) {
        res.status(400).json(error)
    }
})

router.delete("/:id", async (req, res) => {
    const { id } = req.params

    try {
        const compra = await prisma.compra.delete({
            where: { id: Number(id) }
        })
        res.status(200).json(compra)
    } catch (error) {
        res.status(400).json(error)
    }
})

export default router
