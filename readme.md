creatng rpo
i think ishoudl give the inputs as 
route which shoudl comes from a api ,truck speed ,,load,time

Weather-aware Truck Routing helps a truck driver  pick the safest routes.Its checks the weather at point along each route ,at the time the truck is excpected to reach them ,and recommends the route with the least sever weather exposure

3.WHAT THE APP DOES ?
   input : origin , destination,departute time , load weight .
   output : three routes on a map , the risk level at each checkpoint , a recommedfnded route , and a 0 to 48 hour slider that shows how the weather risk chnages over time 

How the recommendation works .
1. Find the  routes from the routign service .
2 . Place checkpoint evry 10,25,or 50 miles.
3.For each check point ,find the weather at the time the truck will be thr e, rate it as low ,Moderate , high ,severe, No travel
4. Rank the routes : fewwest severe miles first , then fewest high miles , then lowest average risk , then shortest time.

The spec doesnt specify the speed  so an average speed to 50 mph

