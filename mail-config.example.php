<?php
// Copy this file to mail-config.php and fill in the mailbox details.
// SMTP account used by mail.php. This file holds a password: do not commit or share it.
return [
    'host'       => 'smtp.hostinger.com',
    'port'       => 587,
    'encryption' => 'tls',
    'username'   => 'sales@hayagrivasolutions.com',
    'password'   => '',   // type the mailbox password between the quotes
    'from'       => 'sales@hayagrivasolutions.com',   // must match the account above
    'to'         => 'sales@hayagrivasolutions.com',   // inbox that receives enquiries
];
