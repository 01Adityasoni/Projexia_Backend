class ApiResponse {
    constructor(statusCode, message = "Success", data) {
        this.statusCode = statusCode;
        this.message = message;
        this.data = data;
        this.success = statusCode >= 200 && statusCode < 300; // success is true for status codes in the range of 200-299, indicating a successful response. For any other status code, success will be false, indicating an error or unsuccessful response.
    }   
}

export default ApiResponse;
