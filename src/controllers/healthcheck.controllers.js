import ApiResponse from '../utils/api-response.js';
import asyncHandler from '../utils/asyncHandler.js';


export const healthCheck = (req, res) => {

   // try{
     //   res.status(200).json(
       //     new ApiResponse(200, "Health check successful", {status: "OK"})
       // )
   // }
   // catch(error){
     //   res.status(500).json(
       //     new ApiResponse(500, "Health check failed", {status: "ERROR"})
       // )

   // }
//}


const healthCheck = asyncHandler(async (req, res) => {
    res.status(200).json(
        new ApiResponse(200, "Health check successful", {status: "OK"})
    );

}

);
}

export default healthCheck;
