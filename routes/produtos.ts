import { PrismaClient } from '@prisma/client'
import { Router } from 'express'
import { z } from 'zod'

const prisma = new PrismaClient()
const router = Router()

// Produto schema (roupa)
const produtoSchema = z.object({
    nome: z.string().min(2),
    descricao: z.string().optional(),
    preco: z.number(),
    foto: z.string().optional(),
    tamanhos: z.string().optional(),
    cor: z.string().optional(),
    estoque: z.number().int().optional(),
    destaque: z.boolean().optional(),
    marcaId: z.number(),
    adminId: z.string().uuid().optional()
})

// Lista todos os produtos ativos
router.get('/', async (req, res) => {
    try {
        const produtos = await prisma.produto.findMany({
            where: { ativo: true },
            include: { marca: true },
            orderBy: { id: 'desc' }
        })
        res.status(200).json(produtos)
    } catch (error) {
        res.status(500).json({ erro: error })
    }
})

// Destaques
router.get('/destaques', async (req, res) => {
    try {
        const produtos = await prisma.produto.findMany({
            where: { ativo: true, destaque: true },
            include: { marca: true },
            orderBy: { id: 'desc' }
        })
        res.status(200).json(produtos)
    } catch (error) {
        res.status(500).json({ erro: error })
    }
})

// Últimos cadastrados (limit 10)
router.get('/ultimos', async (req, res) => {
    try {
        const produtos = await prisma.produto.findMany({
            where: { ativo: true },
            include: { marca: true },
            orderBy: { createdAt: 'desc' },
            take: 10
        })
        res.status(200).json(produtos)
    } catch (error) {
        res.status(500).json({ erro: error })
    }
})

// Top avaliados (calcula média no servidor via SQL agregada)
router.get('/topavaliados', async (req, res) => {
    try {
        const top: any = await prisma.$queryRaw`
      SELECT p.*, m.nome as marca_nome, avg_sub.avg
      FROM produtos p
      JOIN marcas m ON p."marcaId" = m.id
      LEFT JOIN (
        SELECT "produtoId", AVG(nota) as avg, COUNT(*) as cnt
        FROM avaliacoes
        GROUP BY "produtoId"
      ) as avg_sub ON p.id = avg_sub."produtoId"
      WHERE p.ativo = true
      ORDER BY avg_sub.avg DESC NULLS LAST
      LIMIT 10
    `

        res.status(200).json(top)
    } catch (error) {
        res.status(500).json({ erro: error })
    }
})

// Detalhes do produto
router.get('/:id', async (req, res) => {
    const { id } = req.params
    try {
        const produto = await prisma.produto.findFirst({
            where: { id: Number(id), ativo: true },
            include: { marca: true }
        })

        if (!produto) {
            res.status(404).json({ erro: 'Produto não encontrado' })
            return
        }

        // buscar avaliações via SQL raw (retorna lista e média)
        const avals: any = await prisma.$queryRaw`
      SELECT a.*, c.nome as cliente_nome
      FROM avaliacoes a
      JOIN clientes c ON a."clienteId" = c.id
      WHERE a."produtoId" = ${Number(id)}
      ORDER BY a."createdAt" DESC
    `

        const mediaRow: any = await prisma.$queryRaw`
      SELECT AVG(nota) as media, COUNT(*) as total
      FROM avaliacoes
      WHERE "produtoId" = ${Number(id)}
    `

        const media = (mediaRow && mediaRow[0]) ? Number(mediaRow[0].media) : 0

        res.status(200).json({ produto, avaliacoes: avals, media })
    } catch (error) {
        res.status(500).json({ erro: error })
    }
})

// Pesquisa: nome, marca ou preço
router.get('/pesquisa/:termo', async (req, res) => {
    const { termo } = req.params
    const termoNumero = Number(termo)

    try {
        if (isNaN(termoNumero)) {
            const produtos = await prisma.produto.findMany({
                include: { marca: true },
                where: {
                    ativo: true,
                    OR: [
                        { nome: { contains: termo, mode: 'insensitive' } },
                        { marca: { nome: { contains: termo, mode: 'insensitive' } } }
                    ]
                }
            })
            res.status(200).json(produtos)
        } else {
            // se for numero, busca por preco como fallback
            const produtos = await prisma.produto.findMany({ include: { marca: true }, where: { ativo: true, preco: { lte: termoNumero } } })
            res.status(200).json(produtos)
        }
    } catch (error) {
        res.status(500).json({ erro: error })
    }
})

// Criar produto (admin expected)
router.post('/', async (req, res) => {
    const valida = produtoSchema.safeParse(req.body)
    if (!valida.success) {
        res.status(400).json({ erro: valida.error })
        return
    }

    const { nome, descricao = null, preco, foto = null, tamanhos = null, cor = null, estoque = 0, destaque = false, marcaId, adminId = null } = valida.data

    try {
        const produto = await prisma.produto.create({ data: { nome, descricao, preco, foto, tamanhos, cor, estoque, destaque, marcaId, adminId } })
        res.status(201).json(produto)
    } catch (error) {
        res.status(400).json({ error })
    }
})

// Avaliar produto (cliente envia clienteId, nota e comentário opcional)
router.post('/:id/avaliar', async (req, res) => {
    const { id } = req.params
    const { clienteId, nota, comentario } = req.body

    if (!clienteId || !nota) {
        res.status(400).json({ erro: 'Informe clienteId e nota (1-5)' })
        return
    }

    if (nota < 1 || nota > 5) {
        res.status(400).json({ erro: 'Nota deve ser entre 1 e 5' })
        return
    }

    try {
        await prisma.$executeRaw`
      INSERT INTO avaliacoes ("clienteId", "produtoId", nota, comentario, "createdAt", "updatedAt")
      VALUES (${clienteId}, ${Number(id)}, ${nota}, ${comentario ?? null}, NOW(), NOW())
    `
        res.status(201).json({ ok: true })
    } catch (error) {
        res.status(400).json(error)
    }
})

// Alternar destaque do produto
router.patch('/destacar/:id', async (req, res) => {
    const { id } = req.params
    try {
        const produto = await prisma.produto.findUnique({
            where: { id: Number(id) }
        })
        
        if (!produto) {
            res.status(404).json({ erro: 'Produto não encontrado' })
            return
        }

        const produtoAtualizado = await prisma.produto.update({
            where: { id: Number(id) },
            data: { destaque: !produto.destaque }
        })
        
        res.status(200).json(produtoAtualizado)
    } catch (error) {
        res.status(400).json({ erro: error })
    }
})

// Excluir (soft) produto
router.delete('/:id', async (req, res) => {
    const { id } = req.params
    try {
        const produto = await prisma.produto.update({ where: { id: Number(id) }, data: { ativo: false } })
        res.status(200).json(produto)
    } catch (error) {
        res.status(400).json({ erro: error })
    }
})

export default router
