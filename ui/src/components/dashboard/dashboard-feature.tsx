import { LineChart, lineClasses, lineElementClasses } from '@mui/x-charts/LineChart';
import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import { axisClasses } from 'node_modules/@mui/x-charts/esm/ChartsAxis/axisClasses';
import { chartsTooltipClasses } from '@mui/x-charts';
import { gridClasses } from '@mui/material/Grid';

export default function DashboardFeature() {
    const [data, setData] = useState([]); 

    const fetchData = async () => {
        // Simulate fetching data from an API
        const newData = await fetch('http://localhost:3000/pools');
        const jsonData = await newData.json();
        console.log(jsonData);
        let newDataset = [];
        for (const token of jsonData) {
            console.log(token.token);
            
            const newSeries = {
                id: token.name,
                data: token.percentChangeSeries.map((entry: any) => entry.y),
                showMark: false, labelMarkType: 'line',
                label: token.token,
            }
            newDataset.push(newSeries);
        }
        setData(newDataset);
    }  

    useEffect(() => {
        fetchData();
    }, [])

    return (
    <div>
      <div className="max-w-xl mx-auto py-6 sm:px-6 lg:px-8 text-center text-white bg-gray-900 rounded-lg">
            <LineChart
                slotProps={{
                    tooltip: {
                        sx: {
                            [`&.${chartsTooltipClasses.root} .${chartsTooltipClasses.paper}`]: {
                            backgroundColor: '#212121',
                            color: 'white',
                            },
                            [`&.${chartsTooltipClasses.root} .${chartsTooltipClasses.valueCell}`]: {
                            backgroundColor: '#212121',
                            color: 'white',
                            },
                            [`&.${chartsTooltipClasses.root} .${chartsTooltipClasses.cell}`]: {
                            backgroundColor: '#212121',
                            color: 'white',
                            },
                        },
                    },
                }}
                sx={(theme) => ({
                    [`.${lineClasses}`]: {
                        fill: (theme.vars || theme).palette.background.paper,
                        strokeWidth: 5,
                    },
                    [`.MuiChartsLegend-label`]: {
                        color: '#bdbdbd',
                    },
                    [`.${axisClasses.root}`]: {
                        [`.${axisClasses.tick}, .${axisClasses.line}`]: {
                            stroke: '#ff000000',
                        },
                        [`.${axisClasses.tickLabel}`]: {
                            fill: '#bdbdbd00',
                        },
                    },
                    backgroundImage:
                    'linear-gradient(rgba(0, 0, 0, 0) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 0, 0, 0.1) 1px, transparent 1px)',
                    })
                }
                loading={data.length === 0}
                series={data}
                height={300}
                xAxis={[{ position:'none', scaleType: 'linear', data: data[1]?.data.map((_, index) => index), hideTooltip: true }]}
                yAxis={[{ position:'none', valueFormatter: (value:any) => `${value.toFixed(0)}%`}]}
        />
      </div>
    </div>
  )
}
