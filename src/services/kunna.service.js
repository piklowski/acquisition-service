async function getFeatures() {
    // TODO 1: Obtener los datos desde KUNNA.

    //TODO: conectar con kunna con fetch.pdf

    // TODO 2: Procesar los datos recibidos.

    // TODO 3: Construir el vector de siete features.

    // TODO 4: Devolver el vector.

    const error = new Error("KUNNA service is not implemented");

    error.code = "NOT_IMPLEMENTED";

    throw error;
}

module.exports = {
    getFeatures,
};
