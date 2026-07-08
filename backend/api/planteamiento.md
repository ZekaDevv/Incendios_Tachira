# Procesos

- Consultar datos
- Almacenar datos
- Crear API 
  - El front hara las peticiones
  - Validara la request
  - Consultar datos en la base de datos
- Enviar datos
- Manejo de errores



## Planteamiento

Como tal el back se encarara del manejo de datos, no hara manejo de procesos, se encargara de consultar todos los datos de la NASA, validar la coherencia o existencia de la base de datos (Se puede crear un cache interno dentro del server para almacenar la ultima petición de la base de datos y comparar, si existe, significa que ya se guardo en la base de datos, entonces se elimina, sino, se almacena, en cambio los registros que no fueron comparados, significan que se dejo de monitorear su incendios, entonces se elimina del cache), crear una API donde se pueda conectar el Front, y pueda conectar la base de datos al front para manejar todas las estadisticas, hay que tener cuidado con el manejo de errores, ya que, cualquier error puede generar que se dupliquen datos en la base de datos. 

Por ahora no habra registro de datos desde el front para la base de datos, se puede plantear en un futuro un login el cual se pueda registrar la persona con su localidad, y en base a los incendios entrantes, poder relacionar los incendios a la localidad y mandar alertas de que se esta generando un incendio, pero será más adelante.
