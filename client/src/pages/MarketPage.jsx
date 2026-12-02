import { useParams } from 'react-router-dom'

function MarketPage() {
  const { id } = useParams()

  return (
    <main>
      <h1>Market</h1>
      <p>Market id: { id }</p>
    </main>
  )
}

export default MarketPage