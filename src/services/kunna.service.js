function getTimeRange() {
    const now = new Date();
    const predictionDate = new Date(
        Date.UTC(
            now.getUTCFullYear(),
            now.getUTCMonth(),
            now.getUTCDate(),
            0,
            0,
            0,
            0,
        ),
    );
    if (now.getHours() >= 23) {
        predictionDate.setUTCDate(predictionDate.getUTCDate() + 1);
    }
    const timeEnd = new Date(predictionDate);
    const timeStart = new Date(predictionDate);
    timeEnd.setUTCMilliseconds(-1);
    timeStart.setUTCDate(timeStart.getUTCDate() - 3);
    return { predictionDate, timeStart, timeEnd };
}

async function fetchKunna(timeStart, timeEnd) {
    const KUNNA_URL =
        process.env.KUNNA_URL ||
        "https://api.kunna.io/openapi/measurements/query/data/aggregation";
    const TOKEN = process.env.KUNNA_TOKEN;
    const ALIAS = process.env.KUNNA_ALIAS || "6339566";

    const headers = {
        "Content-Type": "application/json",
        "x-token-open-api": TOKEN,
    };

    const body = {
        time_range: {
            start: timeStart.toISOString(),
            end: timeEnd.toISOString(),
        },
        aggregation: {
            operations: "sum",
            interval_minutes: 1440,
            group_by: "device_id",
        },
        filters: [
            { field: "device_id", values: [ALIAS] },
            { field: "magnitude", values: ["electricityfacility"] },
        ],
        export_format: "json",
    };

    const response = await fetch(KUNNA_URL, {
        method: "POST",
        headers: headers,
        body: JSON.stringify(body),
    });

    if (!response.ok) {
        throw new Error(`KUNNA_BAD_STATUS: ${response.status}`);
    }

    const json = await response.json();
    if (!Array.isArray(json?.data?.records)) {
        throw new Error("KUNNA_INVALID_RESULT");
    }

    return json;
}

function processMeasurements(data) {
    const records = data.data.records;
    const measurements = records
        .map((record) => ({
            timestamp: record.timestamp,
            consumption: Number(record.value),
        }))
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    if (measurements.length < 3) {
        throw new Error("Insufficient measurements from KUNNA");
    }
    return measurements.slice(0, 3);
}

function buildFeatures(measurements, predictionDate) {
    return [
        measurements[0].consumption, // consumo_t
        measurements[1].consumption, // consumo_t-1
        measurements[2].consumption, // consumo_t-2
        predictionDate.getUTCHours(), // hora
        (predictionDate.getUTCDay() + 6) % 7, // dia_semana
        predictionDate.getUTCMonth() + 1, // mes
        predictionDate.getUTCDate(), // dia_mes
    ];
}

async function acquireSample() {
    const timeRange = getTimeRange();
    const data = await fetchKunna(timeRange.timeStart, timeRange.timeEnd);
    const measurements = processMeasurements(data);
    const features = buildFeatures(measurements, timeRange.predictionDate);

    return {
        source: "KUNNA",
        deviceId: process.env.KUNNA_ALIAS || "6339566",
        magnitude: "electricityfacility",
        metric: "kWh",
        timeStart: timeRange.timeStart,
        timeEnd: timeRange.timeEnd,
        predictionDate: timeRange.predictionDate,
        measurements: measurements,
        features: features,
        featureCount: features.length,
    };
}

module.exports = {
    acquireSample,
    getFeatures: acquireSample,
};
