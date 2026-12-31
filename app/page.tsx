import {prisma} from './lib/prisma'
import {keys,masterKomoditas} from './lib/catalog'
import Warga from './Warga'
export const dynamic='force-dynamic'

export default async function Home(){
 const status:Record<string,string>={}
 try{
   const stocks=await prisma.warehouseStock.findMany({
     where:{itemName:{in:keys}},select:{itemName:true,quantity:true}
   })
   for(const {itemName,quantity} of stocks){
     const rule=masterKomoditas[itemName]
     if(rule)status[itemName]=quantity<=0?'EMPTY':quantity>=rule.stokMax?'HOLD':'OPEN'
   }
 }catch{console.error('Status persediaan tidak dapat dimuat.')}
 return <Warga status={status}/>
}
