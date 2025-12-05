import express from 'express'
import cors from 'cors'

import 'dotenv/config'

import routesMarcas from './routes/marcas'
import routesProdutos from './routes/produtos'
import routesLogin from './routes/login'
import routesClientes from './routes/clientes'
import routesCompras from './routes/compras'
import routesDashboard from './routes/dashboard'
import routesAdminLogin from './routes/adminLogin'
import routesAdmins from './routes/admins'

const app = express()
const port = 3000

app.use(express.json())
app.use(cors())

app.use("/marcas", routesMarcas)
app.use("/produtos", routesProdutos)
app.use("/clientes/login", routesLogin)
app.use("/clientes", routesClientes)
app.use("/compras", routesCompras)
app.use("/dashboard", routesDashboard)
app.use("/admins/login", routesAdminLogin)
app.use("/admins", routesAdmins)


app.get('/', (req, res) => {
  res.send('API: Loja de Roupas - API')
})

app.listen(port, () => {
  console.log(`Servidor rodando na porta: ${port}`)
})