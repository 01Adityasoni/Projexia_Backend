import express from "express";
import cors from "cors";
import healthcheckRoutes from "./routes/healthcheck.routes.js";
import authRoutes from "./routes/auth.routes.js";
import cookieParser from "cookie-parser";
import errorHandler from "./middlewares/error.middleware.js";




const app = express();



app.use(express.json({limit: "16kb"})); // app.use(express.json()) is a built-in middleware function in Express that parses incoming JSON payloads and makes the data available in req.body. The {limit: "16kb"} option sets the maximum size of the JSON payload to 16 kilobytes. If a request contains a JSON payload larger than this limit, the server will respond with an error. This is useful for preventing abuse and ensuring that the server does not process excessively large requests that could lead to performance issues or security vulnerabilities.
app.use(express.urlencoded({extended: true , limit: "16kb"  }));// app.use(express.urlencoded()) is a built-in middleware function in Express that parses incoming requests with URL-encoded payloads (such as form submissions) and makes the data available in req.body. The {extended: true} option allows for parsing of nested objects, which can be useful for handling complex form data. If extended is set to false, the parsing will only support simple key-value pairs. This middleware is essential for processing form data sent via POST requests.
app.use(express.static("public")); // app.use(express.static("public")) is a built-in middleware function in Express that serves static files from the specified directory, in this case, "public". When a request is made for a file that exists in the "public" directory, Express will automatically serve that file without needing to define a specific route for it. This is commonly used to serve assets like images, CSS files, and JavaScript files that are part of the frontend of a web application.

app.use(cookieParser()); // app.use(cookieParser()) is a middleware function that parses cookies attached to the client request object. It populates the req.cookies property with an object containing the cookies sent by the client. This allows you to easily access and manipulate cookies in your Express application, which is often necessary for handling user sessions, authentication, and other features that rely on cookies for storing information on the client side
// cors confiquration
app.use(cors({
    origin: process.env.CORS_ORIGIN?.split(",") || "http://localhost:5173", // Set the allowed origin(s) for CORS. This can be a single origin or an array of origins. If the CORS_ORIGIN environment variable is defined, it will be split by commas to create an array of allowed origins. If CORS_ORIGIN is not defined, it defaults to "http://localhost:5173", which is commonly used for local development with frontend frameworks like React or Vue.js.  
    credentials: true, // Allow credentials (such as cookies or authorization headers) to be included in cross-origin requests. This is necessary if your frontend needs to send cookies or use authentication when making requests to the backend.  
    methods:["GET" , "POST" ,"PUT","DELETE" ,"PATCH" , "OPTIONS"], // Specify the allowed HTTP methods for cross-origin requests. This ensures that only the specified methods can be used when making requests from different origins. In this case, it allows GET, POST, PUT, DELETE, PATCH, and OPTIONS methods.
    allowedHeaders:["Content-Type" , "Authorization"] // Specify the allowed headers that can be included in cross-origin requests. This ensures that only the specified headers can be sent when making requests from different origins. In this case, it allows the Content-Type and Authorization headers, which are commonly used for sending JSON data and authentication tokens, respectively.
})); // app.use(cors()) is a middleware function that enables Cross-Origin Resource Sharing (CORS) in an Express application. CORS is a security feature implemented by web browsers that restricts web pages from making requests to a different domain than the one that served the web page. By using app.use(cors()), you allow your server to accept requests from different origins, which is essential for enabling communication between your frontend and backend when they are hosted on different domains or ports. This is particularly important in modern web applications where the frontend and backend are often developed and deployed separately.


app.use("/api/v1/healthcheck" , healthcheckRoutes); // app.use("/api/v1/healthcheck", healthcheckRoutes) is a middleware function that mounts the healthcheckRoutes router on the specified path. This means that any requests made to "/api/v1/healthcheck" will be handled by the routes defined in the healthcheckRoutes router. This is a common practice in Express applications to organize routes into separate modules for better maintainability and scalability. In this case, it allows you to keep all health check related routes in a dedicated file (healthcheck.routes.js) and easily manage them without cluttering the main application file (app.js).

app.use("/api/v1/auth" , authRoutes); // app.use("/api/v1/auth", authRoutes) is a middleware function that mounts the authRoutes router on the specified path. This means that any requests made to "/api/v1/auth" will be handled by the routes defined in the authRoutes router. This is a common practice in Express applications to organize routes into separate modules for better maintainability and scalability. In this case, it allows you to keep all authentication-related routes in a dedicated file (auth.routes.js) and easily manage them without cluttering the main application file (app.js).

app.get("/" , (req,res) => {
    res.send("Hello World");
})

app.get("/start" , (req,res) => {
    res.send("Server is starting...");
})

// Global error handler (must be registered after routes)
app.use(errorHandler);

export default app;
