import { MongoClient, ObjectId } from "mongodb";
import tokensFile from "../tokens.json" with { type: "json" };
// Periodically checks which pool has the highest volume
// and saves to db

async function mongoInsertOrUpdate(collection: any, query: any, data: any) {
    try {
        const existing = await collection.findOne(query);
        if (existing) {
            await collection.updateOne(query, { $set: data });
        } else {
            await collection.insertOne(data);
        }
    } catch (err) {
        console.error(err);
    }
}   

async function sleep(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
    const mongo = new MongoClient("mongodb://localhost:27018");
    await mongo.connect();
    const interval = 5 * 60 * 1000; // 5 minutes in milliseconds

    const {tokens} = tokensFile;
    const options = {method: 'GET'};

    while (true) {
        let datasets = [];
        let uniqueTimestamps:string[] = [];

        for (const token of tokens) {
            const pools = await fetch(`https://dlmm.datapi.meteora.ag/pools?query=${token.address}`, options)
                .then(res => {return res.json()})
                .catch(err => console.error(err));
    
            const poolsPairedWithUSDC = pools.data.filter((pool: any) => pool.name.includes("USDC"));
    
            let highestVolumePool = poolsPairedWithUSDC[0];
            poolsPairedWithUSDC.forEach((pool: any) => {
                if (!highestVolumePool['volume'] || pool.volume['24h'] > highestVolumePool.volume['24h']) {
                    highestVolumePool = pool;
                }
            });

            const tsMinus24h = ((Date.now() - 24*60 * 60 * 1000)/1000).toFixed(0);
            
            console.log(`Highest volume pool for ${token.name} is ${highestVolumePool.name} with address ${highestVolumePool.address} with volume ${highestVolumePool.volume['24h']}`);
            const OHLCV =  await (await fetch(`https://dlmm.datapi.meteora.ag/pools/${highestVolumePool.address}/ohlcv?timeframe=4h&start_time=${tsMinus24h}&end_time=${Math.floor(Date.now() / 1000)}`, options)).json();
            
            // First entry is 0% change since it's the starting point
            let percentChangeSinceOpenSeries = [{ x: OHLCV.data[0].timestamp, y: 0 }]; 
            uniqueTimestamps.push(OHLCV.data[0].timestamp);

            const startPrice = OHLCV.data[0].open;
            for (let i = 1; i < OHLCV.data.length; i++) {
                const percentChange = ((OHLCV.data[i].close - startPrice) / startPrice) * 100;
                if(!uniqueTimestamps.includes(OHLCV.data[i].timestamp)) {
                    uniqueTimestamps.push(OHLCV.data[i].timestamp);
                }
                percentChangeSinceOpenSeries.push({ x: OHLCV.data[i].timestamp, y: percentChange });
            }
            
            datasets.push(
                {
                    token: token.name,
                    pool: highestVolumePool.name,
                    address: token.address,
                    pool_address: highestVolumePool.address,
                    volume: highestVolumePool.volume['24h'],
                    ohlcv: OHLCV,
                    percentChangeSeries: percentChangeSinceOpenSeries,
                    timestamp: new Date()
                }
            );
        }
        console.log({uniqueTimestamps});
        uniqueTimestamps.sort();
        
        for (let dataset of datasets) {
            try {
                const db = mongo.db("overlaid-charts-test");
                const collection = db.collection("ohlcv");

                let newPercentChangeSeries = [];

                let prevValue = 0;
                for (let timestamp of uniqueTimestamps) {
                    const entry = dataset.percentChangeSeries.find((entry: any) => entry.x === timestamp);
                    if (entry) {
                        newPercentChangeSeries.push(entry);
                        prevValue = entry.y;
                    } else {
                        newPercentChangeSeries.push({ x: timestamp, y: prevValue });
                    }
                }   

                await mongoInsertOrUpdate(collection,
                    { token: dataset.token },
                    dataset
                );  
                
            } catch (err) {
                console.error(err);
            }
        }   
        console.log("Cycle Complete");
        
        await sleep(interval);
    }
}

main().catch((err) => {
    console.error(err);
});