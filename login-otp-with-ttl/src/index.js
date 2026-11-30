import express from 'express';
import Redis from 'ioredis';

const app = express();
app.use(express.json());
const redis = new Redis(process.env.Redis_URL || 'redis://localhost:6379');

function otpKey(phone){
    return `otp:${phone}`;
}

app.post('/otp',async(req,res) => {
    const {phone} = req.body;
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await redis.set(otpKey(phone),otp,'EX',30); // Set OTP with a TTL of 30 seconds
    res.json({message:"OTP sent successfully",otp});// In a real application, you would send the OTP via SMS or email instead of returning it in the response
})

app.post('/verify-otp',async(req,res) => {
    const {phone,otp} = req.body;
    const savedOtp = await redis.get(otpKey(phone));
    if(!savedOtp){
        return res.status(400).json({message:"OTP expired or not found"});
    }
    if(savedOtp !== otp){
        return res.status(400).json({message:"Invalid OTP"});
    }
    // OTP is valid, proceed with login or registration
    await redis.del(otpKey(phone)); // Delete OTP after successful verification
    res.json({message:"OTP verified successfully"});
})

app.get('/otp/:phone/ttl',async(req,res) => {
    const {phone} = req.params;
    const ttl = await redis.ttl(otpKey(phone));
    res.json({ttl});
})


app.listen(3000,() => {
    console.log('Server is running on port 3000');
})


/*

curl --location 'http://localhost:3000/otp' \
--header 'Content-Type: application/json' \
--data '{
    "phone": "98989898"
}'

curl --location 'http://localhost:3000/verify-otp' \
--header 'Content-Type: application/json' \
--data '{
    "phone": "98989898",
    "otp": "579958"
}'

curl --location --request GET 'http://localhost:3000/otp/98989898/ttl' \
--header 'Content-Type: application/json' \
--data '{
    "phone": "98989898",
    "otp": ""
}'


*/